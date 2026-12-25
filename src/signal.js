/* Kaput signal engine: the rules of the game. Pure logic, no DOM.
   Runs in the browser (window.KaputSignal) and in Node (module.exports). It stands alone: the old ON/OFF lamp engine
   it once sat beside was removed (2026-11-29).

   SIGNALS. A signal is one small integer: code = level * 8 + shape.
     levels 0 none, 1 weak, 2 normal, 3 high
     shapes 0 steady, 1 clock, 2 rounded, 3 noisy, 4 gappy, 5 slow
     Level 0 always has shape 0. "Worse" shapes: steady < clock < slow < rounded < noisy < gappy.
   COARSE readings (what a load or meter shows for free): coarse = level * 2 + (shape is not steady ? 1 : 0),
     and 0 for none. So 0 none, 2 weak steady, 3 weak flickering, 4 normal steady, 5 normal flickering, 6, 7 high.

   PARTS (TYPES2 is append-only: share codes store the index). Every transfer is the single function xfer();
   PARTS2[type].line says the same thing in words, and the tests check every input code against both.

   FAULTS. One fault per rig: (part, mode). MODES is append-only. A mode is valid only on the types in MODE_TYPES.
     Every mode but short is applied to the part's healthy output (the output its inputs and switch would give).
     short: the part's own output is none, and the node feeding its input is DRAGGED: that node's output drops one
     level (normal -> weak, weak -> none, high -> normal, shape kept) before anyone reads it, so every sibling fed
     by that node, and a probe on it, sees the weakened signal.
   SIMULATION. One pass in grid order (x, then index). The dragged node is known before the pass (the input of the
     shorted part) and its drop is applied as soon as its output is computed. Inputs always come from smaller x.

   MODULES. rig.modules = [{ id, name, line, parts: [part indices], sub?: [module indices] }]. A part is listed by at
     most one module. A module starts CLOSED: its interior cannot be probed or fixed. Its PORTS can be probed while
     closed: a part inside it that feeds a part outside it, or is a load or meter. Switches are front-panel controls and
     can be flipped even inside a closed module. { k: 'open', m } opens a module for the rest of the case (cost 1,
     reveals nothing by itself). { k: 'swap', m } replaces the whole module, everything nested in it included: fault
     inside -> solved, verdict 'repaired', scored with a swap penalty; fault outside -> a wrong fix (WRONG_COST, counts
     toward MAX_WRONG).
   NESTING. `sub` lists the modules nested directly inside this one (the children; each child has one parent, no cycles).
     The system is the rig itself; modules nest at most 3 deep (depth 1 = top level, 3 = innermost). A part belongs to the
     innermost module, the one that lists it; a module's CONTENTS are its own parts and its children's contents, and its
     ports are computed on its contents. A module with children may list no parts of its own.
     - A part can be probed when, for every closed module containing it, it is a port of that module. So a port of a
       module can be probed once the modules around that module are open; a top-level module's ports always can.
     - A part can be fixed only when every module containing it is open.
     - A module can be opened or swapped only when its parent is open (top-level modules always can).
     - Swap penalty by depth: SWAP_COSTS = [4, 3, 2] for depth 1, 2, 3 (a smaller board is cheaper to replace).
       SWAP_PENALTY (4) is the top-level cost, so rigs without nesting score as before.

   EXTENDED FAULTS (opt-in). Modes after short (high, trips, drift) are in play on a type that had modes before them
     (supply, regulator, buffer, wire) only in an EXTENDED rig: one with rig.modes2 = 1, or one with any limit or
     sensor. On the new types (limit, sensor) they are always in play. modesFor(t, rig) and modeOk(t, m, rig) take
     the rig; without it they answer for a rig that is not extended. Old rigs therefore have exactly the hypotheses
     they had. Limit setting: part field `max`, a level 1 to 3 (default 2).
     high: the output level goes up one (none stays none, high stays high), shape kept.
     trips: a limit that trips early: computed as the limit's transfer with max one lower (like short, it is not a
       change applied to the healthy output). With max 1, any signal trips it.
     drift: a sensor that reads one level low (high reads normal, normal weak, weak none). A sensor reading high is
       the `high` mode.
     A high fault feeding a node raises every sibling on that node too, so a limit fed from it trips (there is no
     upward drag: a node is only raised by a fault on the node's own part).

   LOGIC (opt-in: the gate family). Six part types after sensor, and wider AND and OR gates:
       and, or     two to four inputs (INS2 is the fewest, INSMAX the most): the two-input rule folded over the inputs.
                   AND gives the lowest level and the worst shape; OR the highest level, and of the inputs at that
                   level the worst shape. The order of the inputs does not matter.
       nand, nor   two to four inputs: none where AND (OR) would give a signal, else normal steady.
       xor         two inputs: normal steady while exactly one has a signal.
       sel         three inputs [a, b, select]: passes a while select is none, b otherwise (a changeover).
       vote        three inputs: the middle level, with the worst shape among the inputs at that level (2 of 3).
       cmp         two inputs [a, b]: normal steady while a's level is above b's, else none.
     INPUT FAULTS. Modes after drift: deaf1 to deaf4 (the part ignores that input: AND, OR, NAND and NOR work from
     the others, every other part reads it as none) and bridge (its first two inputs each see the stronger of the
     two). They are computed on the part's inputs, inside the simulation (xferN), not on its healthy output. deafK
     needs the part to have a K-th input: modeOk(t, m, rig, nIns) and modesFor(t, rig, nIns) take the part's input
     count (without it, the type's fewest). The selector can only lose its select line (deaf3); compare only its
     second input (deaf2; losing the first is dead).
     IN PLAY. On the six new types always. On AND and OR only in a LOGIC rig: one with rig.modes3 = 1, a part of a
     new type, or a gate with more than two inputs (logic(rig)). A rig from before has none of these, so it has
     exactly the hypotheses it had. rig.modes3 rides in the share code's ninth element as 2 (3 with modes2).
     These faults often show only under some switch settings, so they suit inspections (rig.inspect).
     xferN(t, codes, on, max, fm) is the transfer from a list of input codes; for a part with at most two inputs and
     no input fault it is xfer() exactly. A hypothesis is keyed part * HKEY + mode in C.hi (HKEY is 64), so MODES may grow to 64 entries.

   SUPPORTS (opt-in, per part: field u). A part may need more than its inputs: power, an enable, a clock. Its
     supports are the LAST entries of its input list i, and u lists their kinds in the same order, as indexes into
     SUPPORT_KINDS = power, enable, clock (append only); at most MAX_SUPPORTS. mainIns(p) is the number of ordinary
     inputs (i.length minus u.length): the type's input count, the input faults and a wide gate are all judged on
     those. Any part that takes an input may have supports; a supply or a clock may not.
     RULE. The part works out its output from its ordinary inputs, its own fault is applied, and then the supports
     gate it (gate()): with any support at none the output is none; otherwise a power support holds the output's
     level down to its own (a weak supply gives a weak output), and the output keeps its shape. An enable or a
     clock only has to be present. So a part with no power gives nothing whatever its fault, and a stuck part needs
     power to be stuck on. A short still drags the node feeding the part's FIRST input.
     A support is an ordinary wire from an ordinary part: it is probed, it can be the faulty part, and everything
     that walks inputs (ports of a module, what a fault stresses, wiring rules) sees it. Nothing new for par or
     fairness. The kinds only say how the wire is drawn and described. In the share code they ride in a fifteenth
     element, { u: { part: [kinds] } }, written only when a part has supports. A rig without u is as before.

   TOOLS. Free: every load and meter shows its coarse reading. { k: 'meter', p } costs 1 and reads the level.
     { k: 'scope', p } costs 2 and reads level and shape; a scoped point needs no meter (and cannot be metered after).
     Buried parts cost one more for either tool; sealed parts cannot be probed. Loads and meters can be probed.
     { k: 'flip', p } costs 1. Probed readings stay visible and are re-read after every flip.
   FIX. { k: 'fix', p, mode }: right part and mode -> solved (verdict 'proven' when it was the only hypothesis left,
     else 'hunch'); right part, wrong mode -> solved, verdict 'misdiagnosed' (counts as a hunch at best); wrong part
     -> WRONG_COST, all hypotheses on that part removed, MAX_WRONG wrong fixes end the case.
   PAR. Exact minimax (iterative deepening, node budget, greedy fallback) over meter, scope, flip and open, to a state
     where exactly one (part, mode) remains and its part is not inside a closed module.

   COMEBACKS (opt-in, rig.kills). rig.kills = [{ p: part } or { m: module }, ...], at most MAX_KILLS links: targets the
     true fault destroys when they are replaced. While the root fault is there, a new part or module there dies, so
     replacing it seems to fix the job and the customer comes back later.
     DOWNSTREAM (the only targets validate accepts). Follow the wires forward from the fault's output: every part whose
     input chain reaches the faulty part is stressed by it. For a short, the dragged node is the fault's too: the part
     driving that node (its input) and everything that node feeds are stressed as well. The faulty part itself is not
     a target. A part link must name a stressed part; a module link must name a module that does not hold the faulty
     part (swapping that one is a repair) and holds at least one stressed part.
     PLAY. A fix on a killed part (any mode; the faulty part is never killed), or a swap of a module that does not hold
     the faulty part but is killed, holds a killed part, or holds a killed module, CLOSES the job as if it worked:
     G.solved = true, verdict 'comeback' (pending: the customer will be back), G.comeback = { at: step number,
     target: { p } or { m } }, G.comebacks lists every comeback of the case. The step has ok: true, comeback: true,
     verdict 'comeback' and its penalty. The bill is charged as for any fix or swap. It does not count toward MAX_WRONG.
     A swap of a module holding the faulty part stays a repair, a fix on the faulty part stays proven or a hunch.
     SCORE. Each comeback adds COMEBACK_COST (WRONG_COST, 3) plus, for a swap, that module's swap penalty by depth
     (SWAP_COSTS), kept in G.comebackCost. stars(): 1 while the verdict is 'comeback'; a reopened case never gets 3.
     REOPEN. reopen(G) returns a copy of a case closed as 'comeback', reopened: solved false, verdict null,
     G.reopened = true, every probe, flip and open kept, the bill kept, and the hypotheses on the replaced target (the
     part, or every part inside the swapped module) removed with an alibi { step, comeback: true }. A step
     { k: 'reopen' } and an action { k: 'reopen' } are recorded, so replay() and act() reproduce it.
     swapBill on a rig that kills a module describes the tempting swap instead: the cheapest killed module (opens
     around it, then the swap), comeback: true, after = the par bill of the return visit (minimax from the reopened
     state, the fix included), both = the two visits' minutes, dollars and total, and root = the swap of the culprit's
     own module as before (or null).

   INSPECTIONS (opt-in, rig.inspect = 1). The question is not "it broke, why?" but "is anything wrong?": rig.fault may
     be null, a healthy system. The hypotheses gain one NO-FAULT hypothesis (C.none: p -1, m -1, the healthy readings
     everywhere); hypsLeft() and sure() show it as { p: -1, mode: -1, none: true }. The final call is a fix (part and
     mode, as always), a swap, or { k: 'signoff' }: nothing is wrong, release it. A signoff costs nothing on the bill.
     VERDICTS. signoff on a healthy rig: 'cleared' when no-fault was the only hypothesis left (G.proven), else
       'cleared-hunch'; solved. signoff on a faulty rig: 'missed', the worst outcome: G.failed, MISS_COST (10) on the
       score, 0 stars. A fix or a swap on a healthy rig: 'false-alarm': a wrong fix (charged, G.wrong + 1, so WRONG_COST
       on the score) and the job ends, solved (the system is safe) with 1 star. Fixes on a faulty rig work as always.
       stars(): 'cleared' as 'proven' (3 when no wrong fix and tests <= par), 'cleared-hunch' as 'hunch'.
     FAIRNESS. No free symptom is needed at the start (you have to look). Every two opening hypotheses, no-fault
       included, must be told apart by some test, so a fault that never shows where a test can look is refused. A
       faulty inspection rig passes every other rule for its fault (kills included; a healthy rig takes no kills).
     PAR. The same searches with no-fault among the opening hypotheses: the cost of a full check to one hypothesis.
       parBill's leaf for no-fault is the signoff (free).
   PORTIONS (opt-in, any rig). rig.portions = 1 to PORTIONS_MAX: how many probes (meter or scope) the job allows in
     all, as a dish has only so many portions to taste. A probe with none left is refused (act returns null,
     canAfford false); portionsLeft(G) gives what is left (null without the rule). Flips, opens, senses, asks, fixes
     and swaps use none. validate refuses a count below the probes of any line of the par-bill strategy
     (res.needPortions, in parBill too), so the fair bill can always be reached. A hint never points at a probe that
     cannot be taken. The count rides in the share code's twelfth element as p. Without the field nothing changes.
   TIME LIMIT (opt-in, any rig). rig.limit = { min }, 1 to LIMIT_MAX bill minutes. An action that would take G.bill.min
     past it is refused (act returns null); canAfford(G, action) tells that refusal apart and timeLeft(G) gives the
     minutes left (null without a limit). validate refuses a limit below the minutes of any line of the par-bill
     strategy (res.needMin, at least parBill.min). A hint never points at a step the minutes left cannot pay for: it
     gives the sharpest single test that still fits, or nothing (and then costs nothing). Without a limit nothing changes.

   SENSES (opt-in: a rig with rig.senses = 1 or a rig.free list). Faults leave traces besides the signal: a shorted part
     gets hot and smells burnt, a part running high gets warm, corrosion and a loose contact can be seen, a motor that
     stutters can be heard. Four senses, SENSES = sound, heat, smell, look (append only: codes store the index). A sense
     read at a part gives a small code from SENSE_READS, a pure function senseRead(type, sense, mode, in, out) of the
     part's type, its fault mode (-1 when it is not the broken part), and its own input and output codes in the current
     switch setting (in: the code of its first input, after any drag, 0 for a source). SENSE_TABLE is that function:
       sound (load, buffer)  load: by its own output: quiet (none), steady, pulsing (clock, rounded, slow), buzzing
                             (noisy), stuttering (gappy): the same split as its coarse reading and as src/synth.js's
                             voice, only finer. buffer (a relay): clicking when its input has a signal, stuttering when
                             that input is gappy (it chatters), quiet when the input is none or it is dead, stuck or
                             shorted (the armature does not move).
       heat (supply, wire, switch, fuse, regulator, buffer, load, limit: what carries power)  hot: shorted and fed (its
                             input not none); warm: its output is high, or it runs high (mode high) with an output, or a
                             regulator fed high (it burns off the excess); else cold.
       smell (the same types)  burnt: shorted, whatever the setting (the burn has happened); else nothing.
       look (wire, switch, fuse)  corroded: a weak wire; loose: gappy; blown: a dead fuse; else clean. A dead wire
                             looks clean (the break is under the insulation).
     MODULE SENSES. heat and smell can also be read on a CLOSED module from outside ({ k: 'sense', m, s }): the hottest
     reading, or burnt if anything burnt, over its contents' parts where the sense applies. Allowed while the module is
     closed; heat only when it is reachable (its parent open), but a smell carries through covers, so a nested module
     can be smelt with its parent still closed (it tells which inner board burnt without opening anything). Sound and
     look are part-level only (loads are ports, so they can be heard).
     WHERE. A part sense is allowed where the part is not inside a closed module's interior (ports of a closed module
     can be sensed, as they can be probed). Seals and burying do not matter: senses need no contact.
     FREE SENSES. rig.free = [{ p, s }]: points perceived from the start, at no cost, re-read under every setting like the
     free loads. Without the field, a sense rig hears every load for free (sound on loads); free: [] makes nothing free.
     Everything is opt-in, so a rig without senses and free compiles, plays, scores and codes exactly as before.
     PAID. { k: 'sense', p, s } (or m) costs 1 test and rig.time.sense minutes (default SENSE_TIME, 2). Refused where the
     sense does not apply, on a free point, on a point already sensed, inside a closed interior, or on an open module.
     A sensed point stays visible and is re-read after every flip.
     HYPOTHESES. In a sense rig a fault counts when it changes a signal or a sense reading anywhere. Elimination, par,
     parBill, fairness (every two opening hypotheses told apart by some test, senses included), hints, inspections and
     comebacks all use the sense readings. expected() and manual() give the healthy readings, like the test points.
     generate2(seed, level, { senses: true }) makes a sense rig and prefers a fault that a sense solves in fewer tests
     than meter and scope alone (see generateSenses).

   ASK (opt-in, rig.questions = a count, 1 to QUESTIONS_MAX). { k: 'ask', q } asks the customer question q, a whole number
     from 0 to rig.questions - 1 (what each question says is the content's business). 0 tests, no hypothesis change;
     the first ask of the job is free on the bill, every later one costs rig.time.ask minutes (0 to 120, default
     ASK_TIME, 1). Each question can be asked once: a repeat is refused, as is a q out of range, an ask on a closed job,
     past a time limit, or on a rig without questions. G.asked lists the questions asked, in order; the step records q
     and free (the first ask). askCost(G) is the price of the next ask, canAsk(G, q) whether it is allowed.
   COMPARE (opt-in, rig.compare = 1). { k: 'compare' } checks a known-good unit, once per job: COMPARE_COST (1) test and
     rig.time.compare minutes (1 to 120, default COMPARE_TIME, 10). From then on (G.compared) readings(G).compare is
     [{ p, code }]: the healthy code under the current switch setting at every point metered or scoped so far, now and
     later; in a sense rig readings(G).compareSense is [{ p or m, s, code }], the healthy reading at every sense point
     shown (free or read). No hypothesis change: the manual holds the same data, so it buys convenience, never proof.
   Neither action is in par, parBill, hints or any search, and a rig without the fields plays and codes as before. */
(function (root) {
  'use strict';

  /* ---------- signals ---------- */
  var LEVELS = ['none', 'weak', 'normal', 'high'];
  var SHAPES = ['steady', 'clock', 'rounded', 'noisy', 'gappy', 'slow'];
  var RANK = [0, 1, 3, 4, 5, 2];               // badness of each shape: steady < clock < slow < rounded < noisy < gappy
  function SIG(level, shape) {
    level = level | 0; shape = shape | 0;
    if (level <= 0) return 0;
    if (level > 3) level = 3;
    if (shape < 0 || shape > 5) shape = 0;
    return level * 8 + shape;
  }
  function lvl(c) { return c >> 3; }
  function shp(c) { return c & 7; }
  function sigName(c) { return lvl(c) === 0 ? 'none' : LEVELS[lvl(c)] + ', ' + SHAPES[shp(c)]; }
  function worse(a, b) { return RANK[a] >= RANK[b] ? a : b; }
  var CODES = [0];
  (function () { for (var l = 1; l <= 3; l++) for (var s = 0; s < 6; s++) CODES.push(l * 8 + s); })();
  function coarse(c) { return lvl(c) === 0 ? 0 : lvl(c) * 2 + (shp(c) ? 1 : 0); }
  function coarseName(k) { return k === 0 ? 'none' : LEVELS[k >> 1] + ', ' + (k & 1 ? 'flickering' : 'steady'); }
  var NORMAL = 16, CLOCK = 17;

  /* ---------- parts ---------- */
  var TYPES2 = ['supply', 'clock', 'wire', 'switch', 'fuse', 'regulator', 'buffer', 'filter', 'divider', 'and', 'or', 'not', 'load', 'meter',
    'limit', 'sensor', 'nand', 'nor', 'xor', 'sel', 'vote', 'cmp'];
  var OLD_TYPES = 14, OLD_MODES = 8;           // the types and modes of the first version (see EXTENDED FAULTS)
  var LOGIC_TYPES = 16, LOGIC_MODES = 11;      // the first type and the first mode of the gate family (see LOGIC)
  var PARTS2 = {
    supply: { name: 'Supply', ins: 0, line: 'Puts out a normal, steady signal.' },
    clock: { name: 'Clock', ins: 0, line: 'Puts out a normal clock: clean square pulses.' },
    wire: { name: 'Wire', ins: 1, line: 'Passes on what it gets, unchanged.' },
    'switch': { name: 'Switch', ins: 1, line: 'ON passes its input on; OFF gives none.' },
    fuse: { name: 'Fuse', ins: 1, line: 'Passes on what it gets, unchanged. When it blows, it gives none.' },
    regulator: { name: 'Regulator', ins: 1, line: 'Any input but none comes out at normal level with the same shape, except noisy comes out steady. It hides a weak or high feed.' },
    buffer: { name: 'Driver', ins: 1, line: 'Restores the level: weak or high comes out normal, with the same shape. None stays none.' },
    filter: { name: 'Filter', ins: 1, line: 'Noisy comes out steady at the same level, a clock comes out rounded; anything else passes.' },
    divider: { name: 'Divider', ins: 1, line: 'A clock or a rounded clock comes out slow; anything else passes. The level passes.' },
    and: { name: 'AND gate', ins: 2, max: 4, line: 'None if either input is none. Otherwise the lower level; a steady input gates the other one\'s shape, two steady give steady, else the worse shape.' },
    or: { name: 'OR gate', ins: 2, max: 4, line: 'None if both inputs are none. Otherwise the input with the higher level; on a tie, the worse shape.' },
    not: { name: 'Inverter', ins: 1, line: 'None in gives normal steady out; anything else in gives none.' },
    load: { name: 'Load', ins: 1, line: 'A motor, heater or lamp. Shows what it receives, coarsely: level, and steady or flickering.' },
    meter: { name: 'Gauge', ins: 1, line: 'A panel gauge. Shows what it receives, coarsely: level, and steady or flickering.' },
    limit: { name: 'Limit switch', ins: 1, line: 'Passes its input on while the level is at or below its setting (max, weak to high, normal by default). Above the setting it trips and resets: the output cycles on and off, gappy at the input level.' },
    sensor: { name: 'Sensor', ins: 1, line: 'Reports the level it senses as a steady signal; the shape does not pass. None stays none.' },
    nand: { name: 'NAND gate', ins: 2, max: 4, line: 'None while every input has a signal. If any input is none, it gives normal steady.' },
    nor: { name: 'NOR gate', ins: 2, max: 4, line: 'Normal steady while every input is none. If any input has a signal, it gives none.' },
    xor: { name: 'XOR gate', ins: 2, line: 'Normal steady while exactly one input has a signal. None when both do, or neither.' },
    sel: { name: 'Selector', ins: 3, line: 'Passes its first input while its third input, the select line, is none. With a signal on the select line it passes its second input.' },
    vote: { name: 'Voter', ins: 3, line: 'Gives the middle level of its three inputs, so one input that disagrees is outvoted. Of the inputs at that level, the worst shape.' },
    cmp: { name: 'Compare', ins: 2, line: 'Normal steady while its first input is at a higher level than its second. Otherwise none.' }
  };
  var INS2 = {}, INSMAX = {};                  // the fewest and the most input wires of each type
  (function () { for (var i = 0; i < TYPES2.length; i++) { INS2[TYPES2[i]] = PARTS2[TYPES2[i]].ins; INSMAX[TYPES2[i]] = PARTS2[TYPES2[i]].max || PARTS2[TYPES2[i]].ins; } })();
  function isOut(t) { return t === 'load' || t === 'meter'; }

  // The one transfer function: input codes a, b, the switch position on and a limit's setting max (default 2) give
  // the healthy output code.
  function xfer(t, a, b, on, max) {
    var L, sa, sb;
    switch (t) {
      case 'limit':
        if (max === undefined || max === null) max = 2;
        return lvl(a) <= max ? a : SIG(lvl(a), 4);
      case 'sensor': return a ? SIG(lvl(a), 0) : 0;
      case 'supply': return NORMAL;
      case 'clock': return CLOCK;
      case 'wire': case 'fuse': case 'load': case 'meter': return a;
      case 'switch': return on ? a : 0;
      case 'regulator': return a ? SIG(2, shp(a) === 3 ? 0 : shp(a)) : 0;
      case 'buffer': return a ? SIG(2, shp(a)) : 0;
      case 'filter':
        if (!a) return 0;
        if (shp(a) === 3) return SIG(lvl(a), 0);
        if (shp(a) === 1) return SIG(lvl(a), 2);
        return a;
      case 'divider':
        if (!a) return 0;
        return shp(a) === 1 || shp(a) === 2 ? SIG(lvl(a), 5) : a;
      case 'and':
        if (!a || !b) return 0;
        L = Math.min(lvl(a), lvl(b)); sa = shp(a); sb = shp(b);
        if (sa === 0 && sb !== 0) return SIG(L, sb);
        if (sb === 0 && sa !== 0) return SIG(L, sa);
        return SIG(L, worse(sa, sb));
      case 'or':
        if (!a && !b) return 0;
        if (lvl(a) > lvl(b)) return a;
        if (lvl(b) > lvl(a)) return b;
        return SIG(lvl(a), worse(shp(a), shp(b)));
      case 'not': return a ? 0 : NORMAL;
      case 'nand': return xfer('and', a, b) ? 0 : NORMAL;
      case 'nor': return xfer('or', a, b) ? 0 : NORMAL;
      case 'xor': return (a ? 1 : 0) !== (b ? 1 : 0) ? NORMAL : 0;
      case 'cmp': return lvl(a) > lvl(b) ? NORMAL : 0;
    }
    return 0;
  }
  // LOGIC: the transfer of a part from the list of its input codes c, for gates with more than two inputs, the
  // three-input parts (sel, vote) and the input faults. fm is the part's own fault mode when it is one of the input
  // faults (LOGIC_MODES and up), else anything; every other mode is applied to the result by hurt(), as always.
  // For a part with at most two inputs and no input fault this is xfer(t, c[0], c[1], on, max) exactly.
  function foldIns(t, c) {
    if (!c.length) return 0;
    var o = c[0];
    for (var i = 1; i < c.length; i++) o = xfer(t, o, c[i]);
    return o;
  }
  function xferN(t, c, on, max, fm) {
    var k, x;
    if (fm >= DEAF1 && fm <= DEAF4) {
      k = fm - DEAF1;
      if (k < c.length) {
        if (t === 'and' || t === 'nand' || t === 'or' || t === 'nor') { x = c.slice(); x.splice(k, 1); c = x; }   // works from the others
        else { c = c.slice(); c[k] = 0; }                                                                         // reads it as none
      }
    } else if (fm === BRIDGE && c.length >= 2) {
      c = c.slice(); c[0] = c[1] = xfer('or', c[0], c[1]);
    }
    switch (t) {
      case 'and': case 'or': return foldIns(t, c);
      case 'nand': return foldIns('and', c) ? 0 : NORMAL;
      case 'nor': return foldIns('or', c) ? 0 : NORMAL;
      case 'sel': return c[2] ? (c[1] | 0) : (c[0] | 0);
      case 'vote':
        var ls = [lvl(c[0] | 0), lvl(c[1] | 0), lvl(c[2] | 0)].sort(function (p, q) { return p - q; }), L = ls[1], s = 0;
        if (!L) return 0;
        for (k = 0; k < 3; k++) if (lvl(c[k] | 0) === L) s = worse(s, shp(c[k]));
        return SIG(L, s);
    }
    return xfer(t, c.length > 0 ? c[0] : 0, c.length > 1 ? c[1] : 0, on, max);
  }
  /* ---------- supports (see SUPPORTS) ---------- */
  var SUPPORT_KINDS = ['power', 'enable', 'clock'], MAX_SUPPORTS = 3;   // append only
  function nSup(p) { return p && Array.isArray(p.u) ? p.u.length : 0; }
  function mainIns(p) { return p && Array.isArray(p.i) ? Math.max(0, p.i.length - nSup(p)) : 0; }
  // The output o of a part after its supports: codes s (in the order of u), kinds u.
  function gate(o, s, u) {
    if (!o) return 0;
    var L = lvl(o), k;
    for (k = 0; k < s.length; k++) {
      if (!s[k]) return 0;
      if (u[k] === 0 && lvl(s[k]) < L) L = lvl(s[k]);
    }
    return SIG(L, shp(o));
  }
  // Does this part need xferN (see LOGIC)? Never true for a part of a rig from before the gate family.
  function needsN(p, isFault, fm) { return mainIns(p) > 2 || (isFault && fm >= LOGIC_MODES); }

  /* ---------- faults ---------- */
  var MODES = ['dead', 'stuck', 'weak', 'noisy', 'gappy', 'rounded', 'slow', 'short', 'high', 'trips', 'drift',
    'deaf1', 'deaf2', 'deaf3', 'deaf4', 'bridge'];   // append only, at most HKEY entries (see C.hi)
  var SHORT = 7, HIGH = 8, TRIPS = 9, DRIFT = 10, DEAF1 = 11, DEAF4 = 14, BRIDGE = 15;
  var HKEY = 64;                               // C.hi[part * HKEY + mode] is the hypothesis of that part and mode
  var GATES_N = ['and', 'or', 'nand', 'nor'];
  var MODE_TYPES = {
    dead: TYPES2.slice(),
    stuck: ['switch', 'buffer', 'regulator', 'and', 'or', 'not', 'divider', 'nand', 'nor', 'xor', 'cmp'],
    deaf1: GATES_N.concat(['xor', 'vote']),
    deaf2: GATES_N.concat(['xor', 'vote', 'cmp']),
    deaf3: GATES_N.concat(['vote', 'sel']),
    deaf4: GATES_N.slice(),
    bridge: ['and', 'nand', 'sel', 'vote'],
    weak: ['supply', 'clock', 'wire', 'regulator', 'buffer'],
    noisy: ['supply', 'regulator', 'filter', 'wire'],
    gappy: ['wire', 'switch', 'fuse'],
    rounded: ['buffer', 'wire', 'filter'],
    slow: ['clock'],
    short: ['load', 'buffer', 'regulator', 'filter', 'wire'],
    high: ['supply', 'regulator', 'buffer', 'wire', 'sensor'],
    trips: ['limit'],
    drift: ['sensor']
  };
  var MODE_LINES = {
    dead: 'Gives none, whatever comes in.',
    stuck: 'Gives normal steady, whatever comes in.',
    weak: 'Its output drops one level (never below weak while there is a signal).',
    noisy: 'Noise rides on its output: the shape turns noisy.',
    gappy: 'A bad connection: pulses go missing, the shape turns gappy.',
    rounded: 'Its edges go soft: a clock comes out rounded.',
    slow: 'Runs at the wrong, lower frequency: the clock comes out slow.',
    short: 'Gives none, and drags down the node feeding it: everything else on that node sees one level less.',
    high: 'Its output rises one level (high stays high), shape kept.',
    trips: 'Trips early, as if its setting were one level lower: the output cycles on and off at a lower level.',
    drift: 'Reads one level low: high reads normal, normal reads weak, weak reads none.',
    deaf1: 'Ignores its first input: it acts as if that wire were not there.',
    deaf2: 'Ignores its second input: it acts as if that wire were not there.',
    deaf3: 'Ignores its third input: it acts as if that wire were not there.',
    deaf4: 'Ignores its fourth input: it acts as if that wire were not there.',
    bridge: 'Its first two inputs are bridged: each one sees the stronger of the two.'
  };
  // Is the rig a LOGIC rig (see LOGIC)? Only then are the input faults in play on AND and OR gates.
  function logic(rig) {
    if (!rig) return false;
    if (rig.modes3) return true;
    var P = rig.parts || [];
    for (var i = 0; i < P.length; i++) if (P[i] && (TYPES2.indexOf(P[i].t) >= LOGIC_TYPES || mainIns(P[i]) > 2)) return true;
    return false;
  }
  // Is the rig extended (see EXTENDED FAULTS)?
  function extended(rig) {
    if (!rig) return false;
    if (rig.modes2) return true;
    var P = rig.parts || [];
    for (var i = 0; i < P.length; i++) if (P[i] && (P[i].t === 'limit' || P[i].t === 'sensor')) return true;
    return false;
  }
  // nIns: how many inputs the part has (an input fault needs its input to exist); without it, the type's fewest.
  function modeOk(t, m, rig, nIns) {
    if (!(m >= 0 && m < MODES.length && MODE_TYPES[MODES[m]].indexOf(t) >= 0)) return false;
    if (m >= LOGIC_MODES) {
      if (TYPES2.indexOf(t) < LOGIC_TYPES && !logic(rig)) return false;
      if (m <= DEAF4 && m - DEAF1 >= (nIns === undefined || nIns === null ? INS2[t] : nIns)) return false;
      return true;
    }
    return m < OLD_MODES || TYPES2.indexOf(t) >= OLD_TYPES || extended(rig);
  }
  function modesFor(t, rig, nIns) { var out = []; for (var m = 0; m < MODES.length; m++) if (modeOk(t, m, rig, nIns)) out.push(m); return out; }
  function hurt(m, o) {
    switch (m) {
      case 0: return 0;
      case 1: return NORMAL;
      case 2: return o ? SIG(Math.max(1, lvl(o) - 1), shp(o)) : 0;
      case 3: return o ? SIG(lvl(o), 3) : 0;
      case 4: return o ? SIG(lvl(o), 4) : 0;
      case 5: return shp(o) === 1 ? SIG(lvl(o), 2) : o;
      case 6: return shp(o) === 1 ? SIG(lvl(o), 5) : o;
      case 7: return 0;
      case 8: return o ? SIG(Math.min(3, lvl(o) + 1), shp(o)) : 0;
      case 9: return o;                          // trips works on the limit's setting, inside the simulation
      case 10: return o ? SIG(lvl(o) - 1, shp(o)) : 0;
    }
    return o;
  }
  function drag(o) { return o ? SIG(lvl(o) - 1, shp(o)) : 0; }

  /* ---------- senses (see SENSES) ---------- */
  var SENSES = ['sound', 'heat', 'smell', 'look'];       // append only
  var SOUND = 0, HEAT = 1, SMELL = 2, LOOK = 3;
  var SENSE_READS = {
    sound: ['quiet', 'steady', 'pulsing', 'buzzing', 'stuttering', 'clicking'],
    heat: ['cold', 'warm', 'hot'],
    smell: ['nothing', 'burnt'],
    look: ['clean', 'corroded', 'loose', 'blown']
  };
  var POWER_TYPES = ['supply', 'wire', 'switch', 'fuse', 'regulator', 'buffer', 'load', 'limit'];
  var SOUND_OF_SHAPE = [1, 2, 2, 3, 4, 2];              // steady, clock, rounded, noisy, gappy, slow
  var SENSE_TIME = 2, MODULE_SENSES = [HEAT, SMELL];
  // The one sense function, as a table: for each sense, the types it applies to and its reading (t, mode, in, out).
  var SENSE_TABLE = {
    sound: { types: ['load', 'buffer'], read: function (t, m, a, o) {
      if (t === 'load') return lvl(o) ? SOUND_OF_SHAPE[shp(o)] : 0;
      return !lvl(a) || m === 0 || m === 1 || m === SHORT ? 0 : (shp(a) === 4 ? 4 : 5);
    } },
    heat: { types: POWER_TYPES, read: function (t, m, a, o) {
      if (m === SHORT) return lvl(a) ? 2 : 0;
      return lvl(o) === 3 || (m === HIGH && lvl(o) > 0) || (t === 'regulator' && lvl(a) === 3) ? 1 : 0;
    } },
    smell: { types: POWER_TYPES, read: function (t, m) { return m === SHORT ? 1 : 0; } },
    look: { types: ['wire', 'switch', 'fuse'], read: function (t, m) {
      if (m === 4) return 2;
      if (m === 2 && t === 'wire') return 1;
      if (m === 0 && t === 'fuse') return 3;
      return 0;
    } }
  };
  function senseIndex(x) { if (typeof x === 'string') return SENSES.indexOf(x); return isInt(x, 0, SENSES.length) ? x : -1; }
  function senseOk(t, s) { s = senseIndex(s); return s >= 0 && SENSE_TABLE[SENSES[s]].types.indexOf(t) >= 0; }
  // The reading of sense s at a part of type t with fault mode m (-1: not broken), input code a, output code o; -1
  // when the sense does not apply to the type.
  function senseRead(t, s, m, a, o) {
    s = senseIndex(s);
    if (!senseOk(t, s)) return -1;
    return SENSE_TABLE[SENSES[s]].read(t, m === undefined || m === null ? -1 : m, a | 0, o | 0);
  }
  function sensesOn(rig) { return !!(rig && (rig.senses || Array.isArray(rig.free))); }

  var LIMITS2 = { parts: 24, switches: 6, modules: 8, cols: 8, rows: 6, label: 16, title: 40, story: 200, author: 24, mname: 24, mline: 200, mid: 12 };
  var WRONG_COST = 3, MAX_WRONG = 3, SWAP_PENALTY = 4, METER_COST = 1, SCOPE_COST = 2, BURY_EXTRA = 1;
  var SWAP_COSTS = [4, 3, 2], MAX_DEPTH = 3;      // swap penalty by module depth 1, 2, 3
  var MAX_KILLS = 8, COMEBACK_COST = WRONG_COST;  // see COMEBACKS
  var MISS_COST = 10, LIMIT_MAX = 10000;          // see INSPECTIONS and TIME LIMIT
  // The time limit of a rig in minutes, or null (none, or not a whole number in range).
  var PORTIONS_MAX = 12;
  function portionsOf(rig) { return rig && inRange(rig.portions, 1, PORTIONS_MAX) ? rig.portions : null; }
  function limitOf(rig) { var L = obj(rig && rig.limit); return L && inRange(L.min, 1, LIMIT_MAX) ? L.min : null; }
  var QUESTIONS_MAX = 12, ASK_TIME = 1, COMPARE_TIME = 10, COMPARE_COST = 1;   // see ASK and COMPARE
  // How many questions the customer can be asked (0: the rig has no ask).
  function questionsOf(rig) { return rig && inRange(rig.questions, 1, QUESTIONS_MAX) ? rig.questions : 0; }

  // The parts the fault (part f, mode m) stresses, as a mask (see COMEBACKS: DOWNSTREAM).
  function stressed(rig, f, m) {
    var P = rig.parts, n = P.length, src = 1 << f, reach = 0, i, j, grew = true;
    if (m === SHORT && P[f].i && P[f].i.length) src |= 1 << P[f].i[0];
    while (grew) {
      grew = false;
      for (i = 0; i < n; i++) {
        if ((reach >> i) & 1) continue;
        var ins = P[i].i || [];
        for (j = 0; j < ins.length; j++) if (((src | reach) >> ins[j]) & 1) { reach |= 1 << i; grew = true; break; }
      }
    }
    return (reach | (src & ~(1 << f))) & ~(1 << f);
  }

  /* THE BILL (additive: score(), stars() and par are untouched). Every action costs whole minutes and whole dollars.
     Everything is optional on the rig; a field that is missing, not a whole number or out of range takes its default.
       rig.shop = { rate }                  labour dollars per hour, 1 to 1000, default 90
       rig.time = { meter, scope, flip, reach }   minutes per action, 1 to 120 (reach 0 to 120): the extra time to probe
                                            a buried part, on a meter or a scope. Defaults TIME_DEFAULTS.
       part.fix = { min, usd }              replacing that part: 0 to 600 minutes, 0 to 100000 dollars. Defaults by type
                                            in FIX_DEFAULTS.
       module.open = { min }                1 to 600, default OPEN_DEFAULT (10), whatever the depth.
       module.swap = { min, usd }           0 to 600, 0 to 100000. Default SWAP_DEFAULT (30 min, $200) at depth 1, scaled
                                            by SWAP_COSTS[depth - 1] / SWAP_COSTS[0] at depth 2 and 3 and rounded:
                                            { 23, 150 } and { 15, 100 }. A field the rig sets is used as it is.
     Hints cost nothing on the bill (they cost a test in score()). A fix charges the part it replaces, right or wrong
     (a misdiagnosed fix too); a swap charges the module swap, right or wrong. Nothing is refunded.
     bill total = usd + round(min * rate / 60), integer dollars. Inside the search a cost is one integer in
     dollar-minutes, U = 60 * usd + rate * min, so total = round(U / 60) exactly and costs add up. */
  var SHOP_DEFAULT = { rate: 90 };
  var TIME_DEFAULTS = { meter: 2, scope: 5, flip: 1, reach: 5 };
  var FIX_DEFAULTS = {
    supply: { min: 15, usd: 40 }, clock: { min: 15, usd: 40 }, wire: { min: 10, usd: 5 }, 'switch': { min: 10, usd: 15 },
    fuse: { min: 2, usd: 2 }, regulator: { min: 15, usd: 40 }, buffer: { min: 15, usd: 40 }, filter: { min: 15, usd: 30 },
    divider: { min: 15, usd: 30 }, and: { min: 10, usd: 20 }, or: { min: 10, usd: 20 }, not: { min: 10, usd: 15 },
    load: { min: 20, usd: 60 }, meter: { min: 10, usd: 35 }, limit: { min: 10, usd: 25 }, sensor: { min: 10, usd: 30 },
    nand: { min: 10, usd: 20 }, nor: { min: 10, usd: 20 }, xor: { min: 10, usd: 20 }, sel: { min: 15, usd: 30 },
    vote: { min: 15, usd: 45 }, cmp: { min: 10, usd: 30 }
  };
  var OPEN_DEFAULT = 10, SWAP_DEFAULT = { min: 30, usd: 200 };
  var BILL_LIMITS = { rate: 1000, act: 120, min: 600, usd: 100000 };
  function inRange(x, lo, hi) { return typeof x === 'number' && x === Math.floor(x) && x >= lo && x <= hi; }
  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : null; }
  function billTotal(min, usd, rate) { return usd + Math.round(min * rate / 60); }
  // The bill's tables for a rig: rate, minutes per action, each part's fix, each module's open and swap.
  function billTables(rig, mods) {
    var P = rig.parts, M = rig.modules || [], sh = obj(rig.shop), tm = obj(rig.time) || {}, i, k;
    var B = { rate: sh && inRange(sh.rate, 1, BILL_LIMITS.rate) ? sh.rate : SHOP_DEFAULT.rate, time: {}, fix: [], fixU: [], open: [], swap: [] };
    for (k in TIME_DEFAULTS) B.time[k] = inRange(tm[k], k === 'reach' ? 0 : 1, BILL_LIMITS.act) ? tm[k] : TIME_DEFAULTS[k];
    if (sensesOn(rig)) B.time.sense = inRange(tm.sense, 1, BILL_LIMITS.act) ? tm.sense : SENSE_TIME;
    if (questionsOf(rig)) B.time.ask = inRange(tm.ask, 0, BILL_LIMITS.act) ? tm.ask : ASK_TIME;
    if (rig.compare) B.time.compare = inRange(tm.compare, 1, BILL_LIMITS.act) ? tm.compare : COMPARE_TIME;
    for (i = 0; i < P.length; i++) {
      var d = FIX_DEFAULTS[P[i].t] || { min: 10, usd: 10 }, f = obj(P[i].fix) || {};
      var fx = { min: inRange(f.min, 0, BILL_LIMITS.min) ? f.min : d.min, usd: inRange(f.usd, 0, BILL_LIMITS.usd) ? f.usd : d.usd };
      B.fix.push(fx); B.fixU.push(60 * fx.usd + B.rate * fx.min);
    }
    for (i = 0; i < M.length; i++) {
      var o = obj(M[i] && M[i].open) || {}, w = obj(M[i] && M[i].swap) || {}, dep = mods[i] ? Math.min(MAX_DEPTH, mods[i].depth) : 1;
      var sc = SWAP_COSTS[dep - 1] / SWAP_COSTS[0];
      B.open.push(inRange(o.min, 1, BILL_LIMITS.min) ? o.min : OPEN_DEFAULT);
      B.swap.push({ min: inRange(w.min, 0, BILL_LIMITS.min) ? w.min : Math.round(SWAP_DEFAULT.min * sc),
        usd: inRange(w.usd, 0, BILL_LIMITS.usd) ? w.usd : Math.round(SWAP_DEFAULT.usd * sc) });
    }
    return B;
  }

  function pop(x) {
    x = x - ((x >> 1) & 0x55555555);
    x = (x & 0x33333333) + ((x >> 2) & 0x33333333);
    return (((x + (x >> 4)) & 0x0F0F0F0F) * 0x01010101) >> 24;
  }
  function bits(mask) { var out = []; for (var i = 0; i < 31; i++) if ((mask >> i) & 1) out.push(i); return out; }

  /* ---------- module geometry ---------- */
  // For module m: mask of its contents (nested modules included), of its own parts, of its ports, the outside parts
  // feeding it and the outside parts it feeds; its parent (-1 at the top), depth (1 at the top), children and
  // ancestors (nearest first). modOf: the innermost module of each part, or -1. Assumes a sound tree (structure()).
  function moduleInfo(rig) {
    var P = rig.parts, M = rig.modules || [], out = [], modOf = [], i, j, k;
    for (i = 0; i < P.length; i++) modOf.push(-1);
    for (k = 0; k < M.length; k++) for (j = 0; j < M[k].parts.length; j++) modOf[M[k].parts[j]] = k;
    for (k = 0; k < M.length; k++) out.push({ mask: 0, own: 0, ports: 0, feeders: 0, feeds: 0, parent: -1, depth: 1, sub: [], anc: [] });
    for (k = 0; k < M.length; k++) {
      var sb = M[k].sub || [];
      for (j = 0; j < sb.length; j++) if (out[sb[j]] && out[sb[j]].parent < 0 && sb[j] !== k) { out[sb[j]].parent = k; out[k].sub.push(sb[j]); }
    }
    for (k = 0; k < M.length; k++) {
      var a = out[k].parent, guard = 0;
      while (a >= 0 && guard++ < M.length) { out[k].anc.push(a); a = out[a].parent; }
      out[k].depth = out[k].anc.length + 1;
    }
    for (i = 0; i < P.length; i++) if (modOf[i] >= 0) {
      out[modOf[i]].own |= (1 << i);
      out[modOf[i]].mask |= (1 << i);
      for (j = 0; j < out[modOf[i]].anc.length; j++) out[out[modOf[i]].anc[j]].mask |= (1 << i);
    }
    for (k = 0; k < M.length; k++) {
      var mk = out[k].mask;
      for (i = 0; i < P.length; i++) {
        var inK = (mk >> i) & 1;
        if (inK && isOut(P[i].t)) out[k].ports |= (1 << i);
        var ins = P[i].i || [];
        for (j = 0; j < ins.length; j++) {
          var s = ins[j], sIn = (mk >> s) & 1;
          if (sIn && !inK) { out[k].ports |= (1 << s); out[k].feeds |= (1 << i); }
          if (inK && !sIn) out[k].feeders |= (1 << s);
        }
      }
    }
    return { mods: out, modOf: modOf };
  }
  function ports(rig, m) { var I = moduleInfo(rig); return I.mods[m] ? bits(I.mods[m].ports) : []; }

  /* ---------- compile: every hypothesis's code at every part under every switch setting ---------- */
  function compile(rig) {
    var P = rig.parts, n = P.length, i, c, k;
    var order = []; for (i = 0; i < n; i++) order.push(i);
    order.sort(function (a, b) { return (P[a].x - P[b].x) || (a - b); });
    var sw = [], swBit = {}, cfg0 = 0, free = [], freeMask = 0, probeBase = 0, pextra = [];
    for (i = 0; i < n; i++) {
      if (P[i].t === 'switch' && sw.length < LIMITS2.switches) { swBit[i] = sw.length; if (P[i].on) cfg0 |= (1 << sw.length); sw.push(i); }
      if (isOut(P[i].t)) { free.push(i); freeMask |= (1 << i); }
      if (!P[i].s || isOut(P[i].t)) probeBase |= (1 << i);
      pextra.push(P[i].b && !P[i].s ? BURY_EXTRA : 0);
    }
    var nCfg = 1 << sw.length;
    var MI = moduleInfo(rig), mods = MI.mods, nM = mods.length, nO = 1 << nM;
    // For every set of open modules: the parts that cannot be probed (closed interiors) or fixed (closed modules).
    var interior = new Int32Array(nO), hidden = new Int32Array(nO);
    for (var o = 0; o < nO; o++) for (k = 0; k < nM; k++) if (!((o >> k) & 1)) { interior[o] |= mods[k].mask & ~mods[k].ports; hidden[o] |= mods[k].mask; }

    function sim(cfg, fp, fm) {
      var v = new Uint8Array(n), dragged = (fm === SHORT && fp >= 0 && P[fp].i && P[fp].i.length) ? P[fp].i[0] : -1;
      for (var q = 0; q < n; q++) {
        var idx = order[q], p = P[idx], ins = p.i || [];
        var ns = nSup(p), nm2 = ins.length - ns, a = nm2 > 0 ? v[ins[0]] : 0, b = nm2 > 1 ? v[ins[1]] : 0;
        var on = p.t === 'switch' ? (swBit[idx] === undefined ? (p.on ? 1 : 0) : ((cfg >> swBit[idx]) & 1)) : 0;
        var mx = p.t === 'limit' ? (p.max || 2) - (idx === fp && fm === TRIPS ? 1 : 0) : undefined;
        var out;
        if (needsN(p, idx === fp, fm)) { var cs = []; for (var z = 0; z < nm2; z++) cs.push(v[ins[z]]); out = xferN(p.t, cs, on, mx, idx === fp ? fm : -1); }
        else out = xfer(p.t, a, b, on, mx);
        if (idx === fp) out = hurt(fm, out);
        if (ns) { var ss = []; for (var z2 = nm2; z2 < ins.length; z2++) ss.push(v[ins[z2]]); out = gate(out, ss, p.u); }
        if (idx === dragged) out = drag(out);
        v[idx] = out;
      }
      return v;
    }
    function table(fp, fm) {
      var s = new Uint8Array(nCfg * n);
      for (var cc = 0; cc < nCfg; cc++) s.set(sim(cc, fp, fm), cc * n);
      return s;
    }
    // SENSES: the sense points (every part where a sense applies, then heat and smell on each module that holds a
    // part where they apply), their index tables, and the free ones.
    var senses = sensesOn(rig), spts = [], spIdx = {}, smIdx = {}, freeS = [];
    if (senses) {
      for (i = 0; i < n; i++) for (k = 0; k < SENSES.length; k++) if (senseOk(P[i].t, k)) { spIdx[i * 4 + k] = spts.length; spts.push({ p: i, s: k, m: -1 }); }
      for (k = 0; k < nM; k++) for (var ss = 0; ss < MODULE_SENSES.length; ss++) {
        var any = false, sv = MODULE_SENSES[ss];
        for (i = 0; i < n; i++) if (((mods[k].mask >> i) & 1) && senseOk(P[i].t, sv)) any = true;
        if (any) { smIdx[k * 4 + sv] = spts.length; spts.push({ p: -1, s: sv, m: k }); }
      }
      if (Array.isArray(rig.free)) {
        for (i = 0; i < rig.free.length; i++) {
          var fe = rig.free[i], fx = fe && isInt(fe.p, 0, n) ? spIdx[fe.p * 4 + senseIndex(fe.s)] : undefined;
          if (fx !== undefined && freeS.indexOf(fx) < 0) freeS.push(fx);
        }
      } else for (i = 0; i < n; i++) if (P[i].t === 'load') freeS.push(spIdx[i * 4 + SOUND]);
      freeS.sort(function (a, b) { return a - b; });
    }
    var nSP = spts.length;
    // The sense readings of hypothesis (fp, fm) at every sense point under every setting, from its signal table.
    function senTable(sg, fp, fm) {
      var out = new Uint8Array(nCfg * nSP), cc, q, z;
      for (cc = 0; cc < nCfg; cc++) {
        var b = cc * n;
        for (q = 0; q < nSP; q++) {
          var pt = spts[q], r = 0;
          if (pt.m < 0) r = partSense(pt.p, pt.s, b);
          else for (z = 0; z < n; z++) if (((mods[pt.m].mask >> z) & 1) && senseOk(P[z].t, pt.s)) { var rz = partSense(z, pt.s, b); if (rz > r) r = rz; }
          out[cc * nSP + q] = r;
        }
      }
      function partSense(z, s, b) { var ins = P[z].i || []; return senseRead(P[z].t, s, z === fp ? fm : -1, ins.length ? sg[b + ins[0]] : 0, sg[b + z]); }
      return out;
    }
    var healthy = table(-1, 0), hyps = [], hi = {}, senHealthy = senses ? senTable(healthy, -1, -1) : null;
    for (var p = 0; p < n; p++) {
      var ms = modesFor(P[p].t, rig, mainIns(P[p]));
      for (k = 0; k < ms.length; k++) {
        var sig = table(p, ms[k]), differs = false, sen = null;
        for (i = 0; i < sig.length && !differs; i++) if (sig[i] !== healthy[i]) differs = true;
        if (senses) { sen = senTable(sig, p, ms[k]); for (i = 0; i < sen.length && !differs; i++) if (sen[i] !== senHealthy[i]) differs = true; }
        if (!differs) continue;                    // a fault that changes nothing anywhere is no fault
        hi[p * HKEY + ms[k]] = hyps.length;
        hyps.push(senses ? { p: p, m: ms[k], sig: sig, sen: sen } : { p: p, m: ms[k], sig: sig });
      }
    }
    var trueH = -1, none = -1;
    if (rig.fault) { var t = hi[rig.fault[0] * HKEY + rig.fault[1]]; if (t !== undefined) trueH = t; }
    // An inspection: the no-fault hypothesis, last (see INSPECTIONS). A healthy rig's truth.
    if (rig.inspect) {
      none = hyps.length;
      hyps.push(senses ? { p: -1, m: -1, sig: healthy, sen: senHealthy, none: true } : { p: -1, m: -1, sig: healthy, none: true });
      if (!rig.fault) trueH = none;
    }
    // The comeback targets (see COMEBACKS); links that name nothing are ignored here (validate refuses them).
    var killP = 0, killM = 0, KL = Array.isArray(rig.kills) ? rig.kills : [];
    for (k = 0; k < KL.length; k++) {
      if (!KL[k]) continue;
      if (isInt(KL[k].p, 0, n)) killP |= 1 << KL[k].p;
      else if (isInt(KL[k].m, 0, nM)) killM |= 1 << KL[k].m;
    }
    return { rig: rig, n: n, sw: sw, swBit: swBit, nCfg: nCfg, cfg0: cfg0, free: free, freeMask: freeMask, probeBase: probeBase,
      pextra: pextra, mods: mods, modOf: MI.modOf, nM: nM, interior: interior, hidden: hidden, healthy: healthy,
      hyps: hyps, hi: hi, trueH: trueH, sim: sim, bill: billTables(rig, mods), killP: killP, killM: killM,
      inspect: !!rig.inspect, none: none, limit: limitOf(rig), portions: portionsOf(rig), questions: questionsOf(rig), compare: !!rig.compare,
      senses: senses, spts: spts, spIdx: spIdx, smIdx: smIdx, freeS: freeS, nSP: nSP, senHealthy: senHealthy };
  }
  function isNone(C, h) { return h >= 0 && h === C.none; }
  // The sense point of a sense action ({ p, s } or { m, s }), or -1.
  function senseAt(C, a) {
    if (!C.senses || !a) return -1;
    var s = senseIndex(a.s), x;
    if (s < 0) return -1;
    if (a.m !== undefined && a.m !== null) x = isInt(a.m, 0, C.nM) ? C.smIdx[a.m * 4 + s] : undefined;
    else x = isInt(a.p, 0, C.n) ? C.spIdx[a.p * 4 + s] : undefined;
    return x === undefined ? -1 : x;
  }
  // Can sense point x be read for a cost in state st? (Not free, not read yet, reachable: see SENSES: WHERE and
  // MODULE SENSES.)
  function senseable(C, st, x) {
    if (x < 0 || C.freeS.indexOf(x) >= 0 || (st.sen && st.sen.indexOf(x) >= 0)) return false;
    var pt = C.spts[x];
    if (pt.s === SMELL || pt.s === LOOK) return false;              // QUICK LOOK: noticed, never bought
    if (pt.m >= 0) return (pt.s === SMELL || reachable(C, st.opn, pt.m)) && !((st.opn >> pt.m) & 1);
    return !((C.interior[st.opn] >> pt.p) & 1);
  }
  /* QUICK LOOK. Smell and look are not tests: what stands out is simply noticed. In a sense rig every smell and look
     point the player can reach is perceived for free, at the start and again after every action (opening a cover
     brings its parts in reach), and none can be bought. quickSen adds them to the points perceived so far. */
  // A part is noticed only when it is in plain view (no closed cover around it, ports included); a smell from inside a
  // closed module is noticed on the module, which says where, not which part.
  function quickReach(C, opn, x) { var pt = C.spts[x]; return pt.m >= 0 ? !((opn >> pt.m) & 1) : !((C.hidden[opn] >> pt.p) & 1); }
  function quickSen(C, opn, sen) {
    if (!C.senses) return sen;
    var out = (sen || []).slice(), added = false;
    for (var x = 0; x < C.nSP; x++) {
      var s = C.spts[x].s;
      if ((s !== SMELL && s !== LOOK) || C.freeS.indexOf(x) >= 0 || out.indexOf(x) >= 0 || !quickReach(C, opn, x)) continue;
      out.push(x); added = true;
    }
    if (added) out.sort(function (u, v) { return u - v; });
    return out;
  }
  function isQuick(C, x) { var s = C.spts[x].s; return s === SMELL || s === LOOK; }
  function senseAction(C, x) { var pt = C.spts[x]; return pt.m >= 0 ? { k: 'sense', m: pt.m, s: pt.s } : { k: 'sense', p: pt.p, s: pt.s }; }
  function isProbe(a) { return a.k === 'meter' || a.k === 'scope' || a.k === 'sense'; }

  /* ---------- what can be seen ---------- */
  // Everything visible on hypothesis h's rig under setting cfg, as a string (all hypotheses share the masks).
  function viewKey(C, h, cfg, met, sco, sen) {
    var s = h < 0 ? C.healthy : C.hyps[h].sig, base = cfg * C.n, out = '', i;
    for (i = 0; i < C.free.length; i++) out += String.fromCharCode(65 + coarse(s[base + C.free[i]]));
    for (i = 0; i < C.n; i++) {
      if ((sco >> i) & 1) out += String.fromCharCode(97 + s[base + i]);
      else if ((met >> i) & 1) out += String.fromCharCode(48 + lvl(s[base + i]));
    }
    if (C.senses) {
      var r = h < 0 ? C.senHealthy : C.hyps[h].sen, sb = cfg * C.nSP;
      out += '|';
      for (i = 0; i < C.freeS.length; i++) out += String.fromCharCode(48 + r[sb + C.freeS[i]]);
      for (i = 0; sen && i < sen.length; i++) out += String.fromCharCode(48 + r[sb + sen[i]]);
    }
    return out;
  }
  function probeable(C, st) { return C.probeBase & ~C.interior[st.opn]; }
  function fixable(C, st, p) { return !((C.hidden[st.opn] >> p) & 1); }
  // One hypothesis left, and its final call can be made: its part is fixable, or it is no-fault (a signoff).
  function done(C, H, st) { return H.length === 1 && (C.hyps[H[0]].p < 0 || fixable(C, st, C.hyps[H[0]].p)); }
  // A module can be opened or swapped when its parent is open (or it has none).
  function reachable(C, opn, m) { var pa = C.mods[m].parent; return pa < 0 || !!((opn >> pa) & 1); }
  function openable(C, opn, m) { return !((opn >> m) & 1) && reachable(C, opn, m); }
  // The first module to open on the way to part p: the outermost closed one that contains it, or -1.
  function nextOpen(C, opn, p) {
    var m = C.modOf[p], best = -1;
    if (m < 0) return -1;
    var chain = [m].concat(C.mods[m].anc);
    for (var i = 0; i < chain.length; i++) if (!((opn >> chain[i]) & 1)) best = chain[i];
    return best;
  }
  function swapCost(C, m) { return SWAP_COSTS[Math.min(MAX_DEPTH, C.mods[m].depth) - 1]; }

  function listActions(C, st) {
    var out = [], i, pr = probeable(C, st);
    for (i = 0; i < C.n; i++) {
      if (!((pr >> i) & 1) || ((st.sco >> i) & 1)) continue;
      if (!((st.met >> i) & 1)) out.push({ k: 'meter', p: i });
      out.push({ k: 'scope', p: i });
    }
    for (i = 0; i < C.sw.length; i++) out.push({ k: 'flip', p: C.sw[i] });
    for (i = 0; i < C.nM; i++) if (openable(C, st.opn, i)) out.push({ k: 'open', m: i });
    if (C.senses) for (i = 0; i < C.nSP; i++) if (senseable(C, st, i)) out.push(senseAction(C, i));
    return out;
  }
  function after(C, st, a) { var ns = after0(C, st, a); if (C.senses) ns.sen = quickSen(C, ns.opn, ns.sen); return ns; }
  function after0(C, st, a) {
    if (a.k === 'meter') return { cfg: st.cfg, met: st.met | (1 << a.p), sco: st.sco, opn: st.opn, sen: st.sen };
    if (a.k === 'scope') return { cfg: st.cfg, met: st.met & ~(1 << a.p), sco: st.sco | (1 << a.p), opn: st.opn, sen: st.sen };
    if (a.k === 'flip') return { cfg: st.cfg ^ (1 << C.swBit[a.p]), met: st.met, sco: st.sco, opn: st.opn, sen: st.sen };
    if (a.k === 'sense') {
      var x = senseAt(C, a), sen = (st.sen || []).concat([x]).sort(function (u, v) { return u - v; });
      return { cfg: st.cfg, met: st.met, sco: st.sco, opn: st.opn, sen: sen };
    }
    return { cfg: st.cfg, met: st.met, sco: st.sco, opn: st.opn | (1 << a.m), sen: st.sen };
  }
  function actCost(C, a) {
    if (a.k === 'meter') return METER_COST + C.pextra[a.p];
    if (a.k === 'scope') return SCOPE_COST + C.pextra[a.p];
    return 1;                                     // flip, open, sense
  }
  // What an action puts on the bill: { min, usd }. Hints and unknown actions cost nothing.
  function billCost(C, a) {
    var B = C.bill, T = B.time;
    if (!a) return { min: 0, usd: 0 };
    if (a.k === 'meter') return { min: T.meter + (C.pextra[a.p] ? T.reach : 0), usd: 0 };
    if (a.k === 'scope') return { min: T.scope + (C.pextra[a.p] ? T.reach : 0), usd: 0 };
    if (a.k === 'flip') return { min: T.flip, usd: 0 };
    if (a.k === 'sense' && C.senses) return { min: T.sense, usd: 0 };
    if (a.k === 'ask' && C.questions) return { min: T.ask, usd: 0 };       // a later ask: the first is free (askCost)
    if (a.k === 'compare' && C.compare) return { min: T.compare, usd: 0 };
    if (a.k === 'open' && B.open[a.m] !== undefined) return { min: B.open[a.m], usd: 0 };
    if (a.k === 'fix' && B.fix[a.p]) return { min: B.fix[a.p].min, usd: B.fix[a.p].usd };
    if (a.k === 'swap' && B.swap[a.m]) return { min: B.swap[a.m].min, usd: B.swap[a.m].usd };
    return { min: 0, usd: 0 };
  }
  function billU(C, a) { var c = billCost(C, a); return 60 * c.usd + C.bill.rate * c.min; }
  function charge(G, c) {
    G.bill.min += c.min; G.bill.usd += c.usd; G.bill.total = billTotal(G.bill.min, G.bill.usd, G.C.bill.rate);
    return c;
  }
  function splitH(C, H, st, a, ns) {
    // An open shows nothing by itself, except in a sense rig, where the quick look notices what is inside.
    if (a.k === 'open' && !C.senses) return [H.slice()];
    var m = {}, cls = [], i, key, base = st.cfg * C.n + (a.p || 0), sb = a.k === 'sense' ? st.cfg * C.nSP + senseAt(C, a) : 0;
    for (i = 0; i < H.length; i++) {
      var s = C.hyps[H[i]].sig;
      if (a.k === 'meter') key = lvl(s[base]);
      else if (a.k === 'scope') key = s[base];
      else if (a.k === 'sense') key = C.hyps[H[i]].sen[sb];
      else key = viewKey(C, H[i], ns.cfg, ns.met, ns.sco, ns.sen);
      var b = m[key];
      if (!b) { b = []; m[key] = b; cls.push(b); }
      b.push(H[i]);
    }
    return cls;
  }
  function evalAction(C, H, st, a) {
    var ns = after(C, st, a), cls = splitH(C, H, st, a, ns), exp = 0, worst = 0;
    for (var i = 0; i < cls.length; i++) { exp += cls[i].length * cls[i].length / H.length; if (cls[i].length > worst) worst = cls[i].length; }
    return { a: a, ns: ns, cls: cls, exp: exp, worst: worst, splits: cls.length > 1, c: actCost(C, a) };
  }
  // The sharpest test: the most hypotheses cleared, on average, per unit of cost.
  function bestAction(C, H, st) {
    var acts = listActions(C, st), best = null;
    for (var i = 0; i < acts.length; i++) {
      var e = evalAction(C, H, st, acts[i]);
      if (!e.splits) continue;
      e.score = (H.length - e.exp) / e.c;
      if (!best || e.score > best.score + 1e-9 || (Math.abs(e.score - best.score) < 1e-9 && e.worst < best.worst)) best = e;
    }
    return best;
  }
  function stKey(st) { return st.cfg + '|' + st.met + '|' + st.sco + '|' + st.opn + (st.sen && st.sen.length ? '|' + st.sen.join('.') : ''); }
  // When no single test tells anything: walk flips and opens to the nearest state where one does.
  function greedyPick(C, H, st) {
    if (done(C, H, st)) return null;
    if (H.length === 1) return { k: 'open', m: nextOpen(C, st.opn, C.hyps[H[0]].p) };
    var b = bestAction(C, H, st);
    if (b) return b.a;
    var seen = {}; seen[stKey(st)] = 1;
    var q = [{ st: st, first: null }];
    while (q.length) {
      var cur = q.shift(), moves = [], i;
      for (i = 0; i < C.sw.length; i++) moves.push({ k: 'flip', p: C.sw[i] });
      for (i = 0; i < C.nM; i++) if (openable(C, cur.st.opn, i)) moves.push({ k: 'open', m: i });
      for (i = 0; i < moves.length; i++) {
        var ns = after(C, cur.st, moves[i]), ky = stKey(ns);
        if (seen[ky]) continue;
        seen[ky] = 1;
        var first = cur.first || moves[i];
        if (evalAction(C, H, cur.st, moves[i]).splits || bestAction(C, H, ns)) return first;
        q.push({ st: ns, first: first });
      }
    }
    return null;
  }
  function greedyDepth(C, H0, st0) {
    var memo = {};
    function rec(H, st, depth) {
      if (done(C, H, st)) return 0;
      if (depth > 30) return 99;
      var ky = stKey(st) + '|' + H.join(',');
      if (memo[ky] !== undefined) return memo[ky];
      memo[ky] = 99;
      var a = greedyPick(C, H, st), r = 99;
      if (a) {
        var ev = evalAction(C, H, st, a), worst = 0;
        for (var i = 0; i < ev.cls.length; i++) { var d = rec(ev.cls[i], ev.ns, depth + 1); if (d > worst) worst = d; }
        r = Math.min(99, ev.c + worst);
      }
      memo[ky] = r;
      return r;
    }
    return rec(H0, st0, 0);
  }

  /* ---------- par ---------- */
  var BUDGET = {};
  function solve(C, H0, st0, budget) {
    var nodes = 0, memo = {}, limit = budget || 60000;
    function key(H, st) { return stKey(st) + '|' + H.join(','); }
    function rec(H, st, k) {
      if (done(C, H, st)) return true;
      if (k <= 0) return false;
      var ky = key(H, st), e = memo[ky];
      if (e) { if (e.t <= k) return true; if (e.f >= k) return false; }
      else { e = { t: 99, f: 0, a: null }; memo[ky] = e; }
      if (++nodes > limit) throw BUDGET;
      var acts = listActions(C, st), cands = [], i, j;
      for (i = 0; i < acts.length; i++) {
        var c = actCost(C, acts[i]);
        if (c > k) continue;
        var ev = evalAction(C, H, st, acts[i]);
        // A probe that splits nothing can always wait until after the flip that makes it useful, at the same cost.
        // A flip or an open that splits nothing needs something after it, unless the open is what makes the fix possible.
        if (!ev.splits) {
          if (isProbe(acts[i])) continue;
          if (k - c < 1 && !(acts[i].k === 'open' && done(C, H, ev.ns))) continue;
        }
        cands.push(ev);
      }
      cands.sort(function (x, y) { return ((y.splits ? 1 : 0) - (x.splits ? 1 : 0)) || (x.worst - y.worst) || (x.exp - y.exp) || (x.c - y.c); });
      for (i = 0; i < cands.length; i++) {
        var cd = cands[i], ok = true;
        cd.cls.sort(function (x, y) { return y.length - x.length; });
        for (j = 0; j < cd.cls.length; j++) { if (!rec(cd.cls[j], cd.ns, k - cd.c)) { ok = false; break; } }
        if (ok) { if (k < e.t) { e.t = k; e.a = cd.a; } return true; }
      }
      if (k > e.f) e.f = k;
      return false;
    }
    var par = -1, exact = true, kMax = 24;
    try { for (var k = 0; k <= kMax; k++) { if (rec(H0, st0, k)) { par = k; break; } } }
    catch (err) { if (err !== BUDGET) throw err; exact = false; }
    if (par < 0) { exact = false; par = greedyDepth(C, H0, st0); }
    function line(trueH) {
      var H = H0.slice(), st = st0, out = [], guard = 0;
      while (!done(C, H, st) && guard++ < 30) {
        var e = memo[key(H, st)], a = e && e.a && e.t < 99 ? e.a : greedyPick(C, H, st);
        if (!a) break;
        var ev = evalAction(C, H, st, a);
        out.push(a);
        for (var i = 0; i < ev.cls.length; i++) if (ev.cls[i].indexOf(trueH) >= 0) H = ev.cls[i];
        st = ev.ns;
      }
      return out;
    }
    return { par: par, exact: exact, nodes: nodes, line: line };
  }

  /* ---------- par bill ---------- */
  // The cheapest bill that guarantees a proven fix, the fix included: a minimax over dollar-minutes U (see THE BILL)
  // over meter, scope, flip and open, ending where one (part, mode) is left and can be fixed, which then costs that
  // part's fix. Iterative deepening on the budget, each new budget the smallest lower bound the last failed search
  // found (IDA*); the lower bound of a state is the dearest fix among its hypotheses, since every hypothesis ends in a
  // leaf that pays its own fix. Every action costs at least one dollar-minute, so the search ends. Node budget and a
  // greedy fallback (the greedy tester's strategy, priced) as in solve().
  function billSolve(C, H0, st0, budget) {
    var B = C.bill, nodes = 0, memo = {}, limit = budget || 60000;
    function key(H, st) { return stKey(st) + '|' + H.join(','); }
    // Each part's modules, innermost first, with the price of opening each.
    var chainOf = [], openU = [], z;
    for (z = 0; z < C.nM; z++) openU.push(B.rate * B.open[z]);
    for (z = 0; z < C.n; z++) chainOf.push(C.modOf[z] < 0 ? [] : [C.modOf[z]].concat(C.mods[C.modOf[z]].anc));
    // A lower bound: every hypothesis ends in a leaf that pays its fix, after opening every module still closed around it.
    function hfix(H, opn) {
      var m = 0;
      for (var i = 0; i < H.length; i++) {
        var p = C.hyps[H[i]].p;
        if (p < 0) continue;                         // no-fault ends in a free signoff
        var f = B.fixU[p], ch = chainOf[p];
        for (var y = 0; y < ch.length; y++) if (!((opn >> ch[y]) & 1)) f += openU[ch[y]];
        if (f > m) m = f;
      }
      return m;
    }
    // Returns k when the state can be finished within budget k, else a lower bound above k.
    function rec(H, st, k) {
      if (done(C, H, st)) { var f = C.hyps[H[0]].p < 0 ? 0 : B.fixU[C.hyps[H[0]].p]; return f <= k ? k : f; }
      var h0 = hfix(H, st.opn);
      if (h0 > k) return h0;
      var ky = key(H, st), e = memo[ky];
      if (e) { if (e.t <= k) return k; if (k < e.lb) return e.lb; }
      else { e = { t: Infinity, lb: 0, a: null }; memo[ky] = e; }
      if (++nodes > limit) throw BUDGET;
      var acts = listActions(C, st), cands = [], next = Infinity, i, j;
      for (i = 0; i < acts.length; i++) {
        var c = billU(C, acts[i]), lo = c + (acts[i].k === 'open' ? hfix(H, st.opn | (1 << acts[i].m)) : h0);
        if (lo > k) { if (lo < next) next = lo; continue; }
        var ev = evalAction(C, H, st, acts[i]);
        if (!ev.splits && isProbe(acts[i])) continue;   // it can wait for the flip that needs it
        ev.u = c;
        cands.push(ev);
      }
      cands.sort(function (x, y) { return ((y.splits ? 1 : 0) - (x.splits ? 1 : 0)) || (x.worst - y.worst) || (x.u - y.u) || (x.exp - y.exp); });
      for (i = 0; i < cands.length; i++) {
        var cd = cands[i], ok = true;
        cd.cls.sort(function (x, y) { return y.length - x.length; });
        for (j = 0; j < cd.cls.length; j++) {
          var r = rec(cd.cls[j], cd.ns, k - cd.u);
          if (r > k - cd.u) { ok = false; if (cd.u + r < next) next = cd.u + r; break; }
        }
        if (ok) { if (k < e.t) { e.t = k; e.a = cd.a; } return k; }
      }
      if (next > e.lb) e.lb = next;
      return next;
    }
    var value = -1, exact = true, k = hfix(H0, st0.opn), guard = 0;
    try {
      while (k < Infinity && guard++ < 100000) { var r0 = rec(H0, st0, k); if (r0 <= k) { value = k; break; } k = r0; }
    } catch (err) { if (err !== BUDGET) throw err; exact = false; }
    if (value < 0) exact = false;
    // The strategy as one line per hypothesis: the memo's choices where it has them, else the greedy tester's.
    function walk(h) {
      var H = H0.slice(), st = st0, out = [], guard2 = 0;
      while (!done(C, H, st) && guard2++ < 40) {
        var e = exact ? memo[key(H, st)] : null, a = e && e.a ? e.a : greedyPick(C, H, st);
        if (!a) return null;
        var ev = evalAction(C, H, st, a);
        out.push(a);
        for (var i = 0; i < ev.cls.length; i++) if (ev.cls[i].indexOf(h) >= 0) H = ev.cls[i];
        st = ev.ns;
      }
      if (!done(C, H, st)) return null;
      out.push(C.hyps[h].p < 0 ? { k: 'signoff' } : { k: 'fix', p: C.hyps[h].p, mode: C.hyps[h].m });
      return out;
    }
    function price(line) {
      var min = 0, usd = 0;
      for (var i = 0; i < line.length; i++) { var c = billCost(C, line[i]); min += c.min; usd += c.usd; }
      return { min: min, usd: usd, u: 60 * usd + B.rate * min };
    }
    // diag: the dearest line of the same strategy with its last action (the fix or the signoff) left out, the most
    // that proving the fault can cost whichever fault it is.
    var worst = null, maxMin = 0, diag = null;
    for (var q = 0; q < H0.length; q++) {
      var ln = walk(H0[q]), pr = ln ? price(ln) : null;
      if (!pr) { worst = null; diag = null; break; }
      if (!worst || pr.u > worst.u) worst = pr;
      if (pr.min > maxMin) maxMin = pr.min;
      var dg = price(ln.slice(0, -1));
      if (!diag || dg.u > diag.u) diag = dg;
    }
    return { value: value, exact: exact && !!worst && worst.u === value, nodes: nodes, worst: worst, walk: walk, price: price, maxMin: maxMin, diag: diag };
  }
  // parBill for a compiled rig: { min, usd, total, exact, line, nodes, diag, fair }; min and usd are those of the dearest case
  // (the hypothesis whose line costs most), so total = usd + round(min * rate / 60). line is the cheapest path for
  // the true fault, its fix included as the last action. null when no strategy reaches a fix.
  function parBillOf(C, budget) {
    var G = newGame(C), st0 = { cfg: C.cfg0, met: 0, sco: 0, opn: 0, sen: G.sen };
    var b = billSolve(C, G.H, st0, budget);
    if (!b.worst) return null;
    var line = b.walk(C.trueH);
    // Where the true fault's branch has slack, the memo may keep a step it does not need (a flip and its flip back):
    // drop, last first, every step whose removal still leaves the culprit proven and fixable.
    if (line) {
      var proves = function (ln) {
        var R = replay(C, ln.slice(0, -1));
        return R.H.length === 1 && R.H[0] === C.trueH && done(C, R.H, stOf(R)) && R.actions.length === ln.length - 1;
      };
      for (var i = line.length - 2; i >= 0; i--) {
        var t = line.slice(0, i).concat(line.slice(i + 1));
        if (proves(t)) line = t;
      }
    }
    var out = { min: b.worst.min, usd: b.worst.usd, total: billTotal(b.worst.min, b.worst.usd, C.bill.rate), exact: b.exact, line: line || [], nodes: b.nodes };
    // The proof budget (diag) and the fair bill (fair). diag is what proving can cost at most, the repair left out,
    // so it is the same for every fault that fits what is seen at the start and says nothing more about it. fair adds the repair of the fault that
    // is really there (nothing for a healthy rig): a bill no dearer than fair can always be reached by the strategy.
    if (b.diag) {
      var fx = C.trueH >= 0 && C.hyps[C.trueH].p >= 0 ? billCost(C, { k: 'fix', p: C.hyps[C.trueH].p, mode: C.hyps[C.trueH].m }) : { min: 0, usd: 0 };
      out.diag = { min: b.diag.min, usd: b.diag.usd, total: billTotal(b.diag.min, b.diag.usd, C.bill.rate) };
      out.fair = { min: b.diag.min + fx.min, usd: b.diag.usd + fx.usd, total: billTotal(b.diag.min + fx.min, b.diag.usd + fx.usd, C.bill.rate) };
    }
    // An inspection or a timed job: the minutes of the strategy's longest line, what a time limit must cover.
    if (C.inspect || C.limit !== null) out.needMin = Math.max(b.maxMin, b.worst.min);
    // Portions: the most probes any line of the strategy takes, what the count must cover.
    if (C.portions !== null) {
      var need = 0;
      for (var q = 0; q < G.H.length; q++) {
        var wl = b.walk(G.H[q]) || [], np = 0;
        for (var w = 0; w < wl.length; w++) if (wl[w].k === 'meter' || wl[w].k === 'scope') np++;
        if (np > need) need = np;
      }
      out.needPortions = need;
    }
    return out;
  }
  // swapBill: open the modules around the culprit's own (innermost) module, outermost first, and swap that module:
  // the opens' minutes plus the swap's minutes and dollars. null when no module holds the culprit.
  function swapLineOf(C, m) {
    var anc = C.mods[m].anc.slice().reverse(), line = [], min = 0, usd = 0;
    for (var i = 0; i < anc.length; i++) { line.push({ k: 'open', m: anc[i] }); min += C.bill.open[anc[i]]; }
    line.push({ k: 'swap', m: m });
    min += C.bill.swap[m].min; usd += C.bill.swap[m].usd;
    return { min: min, usd: usd, total: billTotal(min, usd, C.bill.rate), m: m, line: line };
  }
  function swapBillOf(C, budget) {
    if (C.trueH < 0 || isNone(C, C.trueH)) return null;
    var m = C.modOf[C.hyps[C.trueH].p], root = m < 0 ? null : swapLineOf(C, m);
    if (!C.killM) return root;
    // A rig that kills a module: the tempting swap, the cheapest killed module that does not hold the culprit.
    var best = null, fp = C.hyps[C.trueH].p;
    for (var k = 0; k < C.nM; k++) {
      if (!((C.killM >> k) & 1) || ((C.mods[k].mask >> fp) & 1)) continue;
      var s = swapLineOf(C, k);
      if (!best || s.total < best.total) best = s;
    }
    if (!best) return root;
    best.comeback = true; best.root = root; best.after = null; best.both = null;
    var G = replay(C, best.line.concat([{ k: 'reopen' }]));
    if (G.reopened && !G.solved) {
      var b = billSolve(C, G.H, stOf(G), budget);
      if (b.worst) {
        best.after = { min: b.worst.min, usd: b.worst.usd, total: billTotal(b.worst.min, b.worst.usd, C.bill.rate), exact: b.exact,
          line: b.walk(C.trueH) || [] };
        var bm = best.min + b.worst.min, bu = best.usd + b.worst.usd;
        best.both = { min: bm, usd: bu, total: billTotal(bm, bu, C.bill.rate) };
      }
    }
    return best;
  }
  // The bill of playing an action line from the start (actions the rules refuse are skipped, as replay() does).
  function billOf(rigOrC, line) {
    var G = replay(asC(rigOrC), line);
    return { min: G.bill.min, usd: G.bill.usd, total: G.bill.total, solved: G.solved, verdict: G.verdict };
  }

  /* ---------- a case in progress ---------- */
  function stOf(G) { return { cfg: G.cfg, met: G.met, sco: G.sco, opn: G.opn, sen: G.sen }; }
  function truthSig(G) { return G.tH >= 0 ? G.C.hyps[G.tH].sig : G.C.healthy; }
  function truthSen(G) { return G.tH >= 0 ? G.C.hyps[G.tH].sen : G.C.senHealthy; }
  // Remove every hypothesis whose prediction differs from what is visible; keep an alibi for each.
  function observe(G, stepNo) {
    var C = G.C, n = C.n, base = G.cfg * n, T = truthSig(G), keep = [], i, j;
    var pts = [];
    for (j = 0; j < C.free.length; j++) pts.push({ p: C.free[j], kind: 'coarse' });
    for (j = 0; j < n; j++) {
      if ((G.sco >> j) & 1) pts.push({ p: j, kind: 'scope' });
      else if ((G.met >> j) & 1) pts.push({ p: j, kind: 'meter' });
    }
    function val(code, kind) { return kind === 'coarse' ? coarse(code) : (kind === 'meter' ? lvl(code) : code); }
    for (i = 0; i < G.H.length; i++) {
      var h = G.H[i], s = C.hyps[h].sig, bad = null;
      for (j = 0; j < pts.length && !bad; j++) {
        var w = val(s[base + pts[j].p], pts[j].kind), was = val(T[base + pts[j].p], pts[j].kind);
        if (w !== was) bad = { step: stepNo, point: pts[j].p, kind: pts[j].kind, would: w, was: was, cfg: G.cfg };
      }
      if (!bad && C.senses) {
        // The senses: the free ones, then every one read (see SENSES).
        var r = C.hyps[h].sen, TS = truthSen(G), sb = G.cfg * C.nSP, sp = C.freeS.concat(G.sen || []);
        for (j = 0; j < sp.length && !bad; j++) {
          if (r[sb + sp[j]] === TS[sb + sp[j]]) continue;
          var pt = C.spts[sp[j]];
          bad = { step: stepNo, kind: 'sense', s: pt.s, would: r[sb + sp[j]], was: TS[sb + sp[j]], cfg: G.cfg };
          if (pt.m >= 0) bad.m = pt.m; else bad.point = pt.p;
        }
      }
      if (bad) G.alibi[h] = bad; else keep.push(h);
    }
    G.H = keep;
  }
  function newGame(C) {
    var H = [];
    for (var i = 0; i < C.hyps.length; i++) H.push(i);
    var G = { C: C, cfg: C.cfg0, met: 0, sco: 0, opn: 0, H: H, tests: 0, wrong: 0, hints: 0, steps: [], alibi: {}, actions: [],
      solved: false, failed: false, proven: false, repaired: false, verdict: null, tH: C.trueH, bill: { min: 0, usd: 0, total: 0 } };
    if (C.senses) G.sen = quickSen(C, 0, []);                  // the sense points read so far (see SENSES); absent in other rigs
    if (C.questions) G.asked = [];                // the questions asked so far (see ASK); absent in other rigs
    if (C.compare) G.compared = false;            // has the known-good unit been checked (see COMPARE)
    observe(G, 0);
    G.hyps0 = G.H.length;
    G.suspects0 = suspectParts(C, G.H).length;
    return G;
  }
  function suspectParts(C, H) {
    var seen = {}, out = [];
    for (var i = 0; i < H.length; i++) { var p = C.hyps[H[i]].p; if (p >= 0 && !seen[p]) { seen[p] = 1; out.push(p); } }
    return out.sort(function (a, b) { return a - b; });
  }
  function grade(C, H, st, ev, best, nsAfterH) {
    if (done(C, H, st)) return 'extra';
    if (!ev.splits) {
      if (ev.a.k === 'flip' || ev.a.k === 'open') {
        if (done(C, nsAfterH, ev.ns)) return 'setup';
        var opened = bestAction(C, nsAfterH, ev.ns);
        if (opened && (!best || opened.score > best.score + 1e-9)) return 'setup';
      }
      return 'none';
    }
    var gain = (H.length - ev.exp) / ev.c, top = best ? best.score : 0;
    return (top <= 1e-9 || gain / top >= 0.85) ? 'sharp' : (gain / top >= 0.5 ? 'solid' : 'soft');
  }
  function isInt(x, lo, hi) { return typeof x === 'number' && x === Math.floor(x) && x >= lo && x < hi; }
  function doTest(G, a) {
    if (G.solved || G.failed || !a) return null;
    var C = G.C, st = stOf(G);
    if (a.k === 'meter' || a.k === 'scope') {
      if (!isInt(a.p, 0, C.n) || !((probeable(C, st) >> a.p) & 1) || ((G.sco >> a.p) & 1)) return null;
      if (a.k === 'meter' && ((G.met >> a.p) & 1)) return null;
      a = { k: a.k, p: a.p };
    } else if (a.k === 'flip') {
      if (!isInt(a.p, 0, C.n) || C.swBit[a.p] === undefined) return null;
      a = { k: 'flip', p: a.p };
    } else if (a.k === 'open') {
      if (!isInt(a.m, 0, C.nM) || !openable(C, G.opn, a.m)) return null;
      a = { k: 'open', m: a.m };
    } else if (a.k === 'sense') {
      var sx = senseAt(C, a);
      if (!senseable(C, st, sx)) return null;
      a = senseAction(C, sx);
    } else return null;
    if (!canAfford(G, a)) return null;
    var hb = G.H.length, partsB = suspectParts(C, G.H).length;
    var ev = evalAction(C, G.H, st, a), best = bestAction(C, G.H, st), T = truthSig(G);
    var seenBefore = viewKey(C, G.tH, G.cfg, G.met, G.sco, G.sen);
    var Hbefore = G.H;
    G.cfg = ev.ns.cfg; G.met = ev.ns.met; G.sco = ev.ns.sco; G.opn = ev.ns.opn; G.tests += ev.c;
    if (C.senses) G.sen = ev.ns.sen || [];
    var n = G.steps.length + 1;
    observe(G, n);
    var step = { n: n, k: a.k, cfg: G.cfg, before: hb, after: G.H.length, partsBefore: partsB, partsAfter: suspectParts(C, G.H).length,
      q: grade(C, Hbefore, st, ev, best, G.H), best: best ? best.a : (greedyPick(C, Hbefore, st) || null), c: ev.c, cost: charge(G, billCost(C, a)) };
    if (a.k === 'open' || (a.k === 'sense' && a.m !== undefined)) step.m = a.m; else step.p = a.p;
    var at = G.cfg * C.n + (a.p || 0);
    if (a.k === 'meter') { step.val = lvl(T[at]); step.exp = lvl(C.healthy[at]); }
    if (a.k === 'scope') { step.val = T[at]; step.exp = C.healthy[at]; }
    if (a.k === 'sense') { var sa = G.cfg * C.nSP + sx; step.s = a.s; step.val = truthSen(G)[sa]; step.exp = C.senHealthy[sa]; }
    if (a.k === 'flip') { step.on = (G.cfg >> C.swBit[a.p]) & 1; step.changed = seenBefore !== viewKey(C, G.tH, G.cfg, G.met, G.sco, G.sen); }
    G.steps.push(step);
    G.actions.push(a);
    return step;
  }
  function modeIndex(x) { if (typeof x === 'string') return MODES.indexOf(x); return isInt(x, 0, MODES.length) ? x : -1; }
  function doFix(G, a) {
    if (G.solved || G.failed || !a) return null;
    var C = G.C, p = a.p, m = modeIndex(a.mode);
    if (!isInt(p, 0, C.n) || m < 0 || !modeOk(C.rig.parts[p].t, m, C.rig, mainIns(C.rig.parts[p])) ||!fixable(C, stOf(G), p) || C.trueH < 0) return null;
    if (!canAfford(G, { k: 'fix', p: p })) return null;
    var t = C.hyps[C.trueH], n = G.steps.length + 1, hb = G.H.length, step;
    G.actions.push({ k: 'fix', p: p, mode: m });
    if (t.p < 0) {
      step = { n: n, k: 'fix', p: p, mode: m, ok: false, before: hb };
      falseAlarm(G, step);
    } else if (p === t.p) {
      G.solved = true;
      var onPart = true;
      for (var i = 0; i < G.H.length; i++) if (C.hyps[G.H[i]].p !== p) onPart = false;
      if (m === t.m) { G.proven = hb === 1; G.verdict = G.proven ? 'proven' : 'hunch'; }
      else G.verdict = 'misdiagnosed';
      step = { n: n, k: 'fix', p: p, mode: m, ok: true, rightMode: m === t.m, trueMode: t.m, proven: G.proven, verdict: G.verdict,
        before: hb, modeUnproven: m === t.m && hb > 1 && onPart };
    } else if ((C.killP >> p) & 1) {
      step = { n: n, k: 'fix', p: p, mode: m, ok: true, before: hb };
      closeComeback(G, step, { p: p }, 0);
    } else {
      G.wrong++;
      var keep = [];
      for (var j = 0; j < G.H.length; j++) { if (C.hyps[G.H[j]].p === p) G.alibi[G.H[j]] = { step: n, fix: true }; else keep.push(G.H[j]); }
      G.H = keep;
      step = { n: n, k: 'fix', p: p, mode: m, ok: false, before: hb, after: G.H.length };
      if (G.wrong >= MAX_WRONG) { G.failed = true; G.verdict = 'failed'; }
    }
    step.cost = charge(G, billCost(C, { k: 'fix', p: p }));
    G.steps.push(step);
    return step;
  }
  function doSwap(G, a) {
    if (G.solved || G.failed || !a) return null;
    var C = G.C;
    if (!isInt(a.m, 0, C.nM) || C.trueH < 0 || !reachable(C, G.opn, a.m)) return null;
    if (!canAfford(G, { k: 'swap', m: a.m })) return null;
    var mask = C.mods[a.m].mask, n = G.steps.length + 1, hb = G.H.length, step;
    G.actions.push({ k: 'swap', m: a.m });
    if (isNone(C, C.trueH)) {
      step = { n: n, k: 'swap', m: a.m, ok: false, before: hb };
      falseAlarm(G, step);
    } else if ((mask >> C.hyps[C.trueH].p) & 1) {
      G.solved = true; G.repaired = true; G.verdict = 'repaired'; G.swapCost = swapCost(C, a.m);
      step = { n: n, k: 'swap', m: a.m, ok: true, verdict: 'repaired', before: hb, penalty: G.swapCost };
    } else if (swapKills(C, a.m)) {
      step = { n: n, k: 'swap', m: a.m, ok: true, before: hb };
      closeComeback(G, step, { m: a.m }, swapCost(C, a.m));
    } else {
      G.wrong++;
      var keep = [];
      for (var j = 0; j < G.H.length; j++) { if ((mask >> C.hyps[G.H[j]].p) & 1) G.alibi[G.H[j]] = { step: n, swap: true }; else keep.push(G.H[j]); }
      G.H = keep;
      step = { n: n, k: 'swap', m: a.m, ok: false, before: hb, after: G.H.length };
      if (G.wrong >= MAX_WRONG) { G.failed = true; G.verdict = 'failed'; }
    }
    step.cost = charge(G, billCost(C, { k: 'swap', m: a.m }));
    G.steps.push(step);
    return step;
  }
  // Does swapping module m (which does not hold the culprit) replace a killed target? (see COMEBACKS)
  function swapKills(C, m) {
    if ((C.killM >> m) & 1 || (C.mods[m].mask & C.killP)) return true;
    for (var k = 0; k < C.nM; k++) if (((C.killM >> k) & 1) && C.mods[k].anc.indexOf(m) >= 0) return true;
    return false;
  }
  function closeComeback(G, step, target, extra) {
    G.solved = true; G.verdict = 'comeback';
    G.comeback = { at: step.n, target: target };
    G.comebacks = (G.comebacks || []).concat([G.comeback]);
    G.comebackCost = (G.comebackCost || 0) + COMEBACK_COST + extra;
    step.verdict = 'comeback'; step.comeback = true; step.pending = true; step.penalty = COMEBACK_COST + extra;
  }
  // A fix or a swap on a healthy inspection rig: a wrong fix, and the job ends (see INSPECTIONS).
  function falseAlarm(G, step) {
    G.wrong++; G.solved = true; G.verdict = 'false-alarm';
    step.verdict = 'false-alarm'; step.falseAlarm = true; step.after = G.H.length;
  }
  // { k: 'signoff' }: nothing is wrong, release it. Inspection rigs only; free on the bill.
  function doSignoff(G) {
    if (!G || G.solved || G.failed || !G.C.inspect || G.C.trueH < 0) return null;
    var C = G.C, n = G.steps.length + 1, hb = G.H.length, step;
    G.actions.push({ k: 'signoff' });
    if (isNone(C, C.trueH)) {
      G.solved = true; G.proven = hb === 1; G.verdict = G.proven ? 'cleared' : 'cleared-hunch';
      step = { n: n, k: 'signoff', ok: true, proven: G.proven, verdict: G.verdict, before: hb };
    } else {
      var t = C.hyps[C.trueH];
      G.failed = true; G.verdict = 'missed';
      step = { n: n, k: 'signoff', ok: false, verdict: 'missed', before: hb, trueP: t.p, trueMode: t.m, penalty: MISS_COST };
    }
    step.cost = { min: 0, usd: 0 };
    G.steps.push(step);
    return step;
  }
  // TIME LIMIT: can action a be paid for in the minutes left? (Always, without a limit.)
  function portionsLeft(G) {
    if (!G || !G.C || G.C.portions === null || G.C.portions === undefined) return null;
    var used = 0;
    for (var i = 0; i < G.steps.length; i++) if (G.steps[i].k === 'meter' || G.steps[i].k === 'scope') used++;
    return Math.max(0, G.C.portions - used);
  }
  function canAfford(G, a) {
    if (!G || !G.C) return false;
    if (a && (a.k === 'meter' || a.k === 'scope') && portionsLeft(G) === 0) return false;
    if (G.C.limit === null || G.C.limit === undefined) return true;
    return G.bill.min + billCost(G.C, a).min <= G.C.limit;
  }
  function timeLeft(G) { return !G || !G.C || G.C.limit === null || G.C.limit === undefined ? null : G.C.limit - G.bill.min; }
  // Reopen a case closed as 'comeback', in place (see COMEBACKS: REOPEN). null when there is nothing to reopen.
  function doReopen(G) {
    if (!G || G.verdict !== 'comeback' || !G.comeback) return null;
    var C = G.C, t = G.comeback.target, n = G.steps.length + 1, hb = G.H.length, keep = [];
    var mask = t.m !== undefined ? C.mods[t.m].mask : (1 << t.p);
    for (var i = 0; i < G.H.length; i++) {
      if ((mask >> C.hyps[G.H[i]].p) & 1) G.alibi[G.H[i]] = { step: G.comeback.at, comeback: true }; else keep.push(G.H[i]);
    }
    G.H = keep; G.solved = false; G.verdict = null; G.reopened = true;
    var step = { n: n, k: 'reopen', at: G.comeback.at, target: t.m !== undefined ? { m: t.m } : { p: t.p }, before: hb, after: keep.length,
      cost: { min: 0, usd: 0 } };
    if (t.m !== undefined) step.m = t.m; else step.p = t.p;
    G.steps.push(step);
    G.actions.push({ k: 'reopen' });
    return step;
  }
  function reopen(G) {
    if (!G || G.verdict !== 'comeback' || !G.comeback) return null;
    var R = {}, k;
    for (k in G) if (Object.prototype.hasOwnProperty.call(G, k)) R[k] = G[k];
    R.H = G.H.slice(); R.steps = G.steps.slice(); R.actions = G.actions.slice(); R.comebacks = G.comebacks.slice();
    R.alibi = {}; for (k in G.alibi) if (Object.prototype.hasOwnProperty.call(G.alibi, k)) R.alibi[k] = G.alibi[k];
    R.bill = { min: G.bill.min, usd: G.bill.usd, total: G.bill.total };
    if (G.sen) R.sen = G.sen.slice();
    if (G.asked) R.asked = G.asked.slice();
    doReopen(R);
    return R;
  }
  function suggest(G) {
    if (G.solved || G.failed) return null;
    return greedyPick(G.C, G.H, stOf(G));
  }
  function doHint(G) {
    if (G.solved || G.failed) return null;
    var a = suggest(G);
    if (a && (a.k === 'meter' || a.k === 'scope') && portionsLeft(G) === 0) a = null;   // PORTIONS: nothing left to probe with
    // TIME LIMIT: never point at (and charge for) a step the minutes left cannot pay for. Point at the sharpest
    // single test that still fits instead; with none, the hint suggests nothing and costs nothing.
    if (a && !canAfford(G, a)) {
      var st = stOf(G), acts = G.H.length > 1 ? listActions(G.C, st) : [], pick = null;
      for (var i = 0; i < acts.length; i++) {
        if (!canAfford(G, acts[i])) continue;
        var e = evalAction(G.C, G.H, st, acts[i]);
        if (!e.splits) continue;
        e.score = (G.H.length - e.exp) / e.c;
        if (!pick || e.score > pick.score + 1e-9 || (Math.abs(e.score - pick.score) < 1e-9 && e.worst < pick.worst)) pick = e;
      }
      a = pick ? pick.a : null;
    }
    if (a) G.tests += 1;
    G.hints++;
    var step = { n: G.steps.length + 1, k: 'hint', a: a, c: a ? 1 : 0, before: G.H.length, after: G.H.length, cost: { min: 0, usd: 0 } };
    G.steps.push(step);
    G.actions.push({ k: 'hint' });
    return step;
  }
  // ASK: what asking now would cost on the bill ({ min, usd }); the first ask is free. null on a rig without questions.
  function askCost(G) {
    if (!G || !G.C || !G.C.questions) return null;
    return G.asked && G.asked.length ? billCost(G.C, { k: 'ask' }) : { min: 0, usd: 0 };
  }
  function canAsk(G, q) {
    if (!G || !G.C || G.solved || G.failed || !G.C.questions || !isInt(q, 0, G.C.questions) || G.asked.indexOf(q) >= 0) return false;
    return G.C.limit === null || G.bill.min + askCost(G).min <= G.C.limit;
  }
  // { k: 'ask', q }: ask the customer question q (0 to rig.questions - 1). No test, no hypothesis change.
  function doAsk(G, a) {
    if (!a || !canAsk(G, a.q)) return null;
    var c = askCost(G), n = G.steps.length + 1, hb = G.H.length;
    G.asked.push(a.q);
    var step = { n: n, k: 'ask', q: a.q, c: 0, before: hb, after: hb, free: G.asked.length === 1, cost: charge(G, c) };
    G.steps.push(step);
    G.actions.push({ k: 'ask', q: a.q });
    return step;
  }
  function canCompare(G) {
    if (!G || !G.C || G.solved || G.failed || !G.C.compare || G.compared) return false;
    return canAfford(G, { k: 'compare' });
  }
  // { k: 'compare' }: check a known-good unit, once. COMPARE_COST tests; readings(G).compare from then on.
  function doCompare(G) {
    if (!canCompare(G)) return null;
    var n = G.steps.length + 1, hb = G.H.length;
    G.compared = true; G.tests += COMPARE_COST;
    var step = { n: n, k: 'compare', c: COMPARE_COST, before: hb, after: hb, cost: charge(G, billCost(G.C, { k: 'compare' })) };
    G.steps.push(step);
    G.actions.push({ k: 'compare' });
    return step;
  }
  function act(G, a) {
    if (!a || typeof a !== 'object') return null;
    if (a.k === 'ask') return doAsk(G, a);
    if (a.k === 'compare') return doCompare(G);
    if (a.k === 'fix') return doFix(G, a);
    if (a.k === 'swap') return doSwap(G, a);
    if (a.k === 'hint') return doHint(G);
    if (a.k === 'reopen') return doReopen(G);
    if (a.k === 'signoff') return doSignoff(G);
    return doTest(G, a);
  }
  function replay(C, actions) {
    var G = newGame(C);
    for (var i = 0; i < (actions || []).length; i++) act(G, actions[i]);
    return G;
  }
  function score(G) { return G.tests + WRONG_COST * G.wrong + (G.repaired ? (G.swapCost || SWAP_PENALTY) : 0) + (G.comebackCost || 0) + (G.verdict === 'missed' ? MISS_COST : 0); }
  function stars(G, par) {
    if (!G.solved) return 0;
    if (G.verdict === 'comeback' || G.verdict === 'false-alarm') return 1;
    if ((G.verdict === 'proven' || G.verdict === 'cleared') && G.wrong === 0 && !G.comebackCost && G.tests <= par) return 3;
    if (G.verdict !== 'repaired' && score(G) <= par + 2) return 2;
    return 1;
  }
  // What the player can see right now: free coarse readings and every probed point.
  function readings(G) {
    var C = G.C, T = truthSig(G), base = G.cfg * C.n, out = { free: [], meter: [], scope: [] }, i;
    for (i = 0; i < C.free.length; i++) out.free.push({ p: C.free[i], coarse: coarse(T[base + C.free[i]]) });
    for (i = 0; i < C.n; i++) {
      if ((G.sco >> i) & 1) out.scope.push({ p: i, code: T[base + i] });
      else if ((G.met >> i) & 1) out.meter.push({ p: i, level: lvl(T[base + i]) });
    }
    // A sense rig: every free sense point and every one read, { p or m, s, code, free } (see SENSES).
    if (C.senses) {
      var TS = truthSen(G), sb = G.cfg * C.nSP, sp = C.freeS.concat(G.sen || []);
      out.sense = [];
      for (i = 0; i < sp.length; i++) {
        var pt = C.spts[sp[i]], e = pt.m >= 0 ? { m: pt.m } : { p: pt.p };
        e.s = pt.s; e.code = TS[sb + sp[i]]; e.free = i < C.freeS.length || isQuick(C, sp[i]);
        out.sense.push(e);
      }
    }
    // After a compare (see COMPARE): the known-good unit's code at every point probed so far, in this setting, and its
    // sense reading at every sense point shown (free or read), in a sense rig.
    if (G.compared) {
      out.compare = [];
      for (i = 0; i < C.n; i++) if (((G.sco | G.met) >> i) & 1) out.compare.push({ p: i, code: C.healthy[base + i] });
      if (C.senses) {
        var hb2 = G.cfg * C.nSP, sp2 = C.freeS.concat(G.sen || []);
        out.compareSense = [];
        for (i = 0; i < sp2.length; i++) {
          var pt2 = C.spts[sp2[i]], e2 = pt2.m >= 0 ? { m: pt2.m } : { p: pt2.p };
          e2.s = pt2.s; e2.code = C.senHealthy[hb2 + sp2[i]];
          out.compareSense.push(e2);
        }
      }
    }
    return out;
  }
  function canSense(G, a) { return !!G && !!G.C && G.C.senses && senseable(G.C, stOf(G), senseAt(G.C, a)); }
  function hypsLeft(G) {
    var out = [];
    for (var i = 0; i < G.H.length; i++) out.push(isNone(G.C, G.H[i]) ? { p: -1, mode: -1, none: true } : { p: G.C.hyps[G.H[i]].p, mode: G.C.hyps[G.H[i]].m });
    return out;
  }
  function sure(G) { return (!G.solved && !G.failed && G.H.length === 1) ? hypsLeft(G)[0] : null; }
  // The true fault, or null (no valid fault, or a healthy inspection rig: see healthy()).
  function culprit(C) { return C.trueH < 0 || isNone(C, C.trueH) ? null : { p: C.hyps[C.trueH].p, mode: C.hyps[C.trueH].m }; }
  function healthyRig(rigOrC) { var C = asC(rigOrC); return isNone(C, C.trueH); }
  function canProbe(G, p) { return isInt(p, 0, G.C.n) && !!((probeable(G.C, stOf(G)) >> p) & 1); }
  function canFix(G, p) { return isInt(p, 0, G.C.n) && fixable(G.C, stOf(G), p); }
  function canOpen(G, m) { return isInt(m, 0, G.C.nM) && openable(G.C, G.opn, m); }
  function canSwap(G, m) { return isInt(m, 0, G.C.nM) && reachable(G.C, G.opn, m); }

  /* ---------- words by kind of system (wording only: nothing here changes a rule, a reading or par) ----------
     Each skin names the levels, shapes, fault modes, tools and part types in its own words. Lists follow the order
     of LEVELS, SHAPES and MODES; modes[name] is [name, what it does, how the result says it]. A rig without a known
     skin reads as electric. Type lines are templates: {none} ... {high} are levels, {steady} ... {slow} are shapes. */
  var SKIN_WORDS = {
    electric: {
      unit: 'power', meter: 'meter', scope: 'scope', outs: 'devices and gauges', steady: 'steady', flicker: 'flickering',
      levels: ['no voltage', 'low voltage', 'normal voltage', 'high voltage'], chip: ['none', 'low', 'normal', 'high'],
      shapes: ['steady', 'pulses', 'soft pulses', 'ripple', 'dropouts', 'slow pulses'],
      glow: ['off', 'weak', 'working', 'too strong'],   // a drum, a heater or a lamp, so no word for light
      modes: {
        dead: ['Dead', 'Gives no voltage, whatever comes in.', 'was dead'],
        stuck: ['Stuck on', 'Gives normal, steady voltage, whatever comes in.', 'was stuck on'],
        weak: ['Weak', 'Its output drops one step: high to normal, normal to low. Low stays low.', 'had gone weak'],
        noisy: ['Noisy', 'What comes out of it is rough instead of smooth, which shows as ripple. The level stays the same.', 'was giving rough power'],
        gappy: ['Bad connection', 'A contact keeps breaking for a moment, so what comes out of it has gaps, called dropouts.', 'had a bad connection'],
        rounded: ['Soft pulses', 'Pulses come out soft, with rounded edges. Steady power passes as it is.', 'was softening the pulses'],
        slow: ['Slow', 'Runs too slowly, so its pulses come out slow.', 'was running slow'],
        'short': ['Shorted', 'Gives no voltage and pulls down the line that feeds it. Everything else on that line reads one step lower.', 'had shorted'],
        high: ['Running high', 'Its output rises one step: low to normal, normal to high. High stays high.', 'was running high'],
        trips: ['Trips early', 'Cuts out one step below its setting, so it keeps tripping and resetting.', 'was tripping early'],
        drift: ['Drifted', 'Reads one step low: high reads normal, normal reads low, low reads nothing.', 'had drifted']
      },
      types: { supply: 'Supply', clock: 'Clock', wire: 'Wire', 'switch': 'Switch', fuse: 'Fuse', regulator: 'Regulator', buffer: 'Driver', filter: 'Filter',
        divider: 'Divider', and: 'AND gate', or: 'OR gate', not: 'Inverter', load: 'Load', meter: 'Gauge', limit: 'Limit switch', sensor: 'Sensor' },
      lines: { fuse: 'A safety part. While it is good it passes on what it gets, unchanged, and when it blows it gives {none}.',
        load: 'A motor, heater or lamp: what the circuit is there to run. Looking is free: you see roughly how strong it is, and whether it is steady or flickering.',
        meter: 'A panel gauge. Looking is free: you see roughly how strong it is, and whether it is steady or flickering.' }
    },
    plumbing: {
      unit: 'flow', meter: 'pressure gauge', scope: 'flow recorder', outs: 'outlets and gauges', steady: 'steady', flicker: 'unsteady',
      levels: ['no flow', 'low flow', 'normal flow', 'high flow'], chip: ['none', 'low', 'normal', 'high'],
      shapes: ['steady', 'pulsing', 'damped pulses', 'surging', 'sputtering', 'slow pulses'],
      glow: ['dry', 'weak', 'full', 'gushing'],
      modes: {
        dead: ['Blocked', 'Passes no flow, whatever comes in.', 'was blocked'],
        stuck: ['Stuck open', 'Gives normal, steady flow, whatever comes in.', 'was stuck open'],
        weak: ['Partly blocked', 'Something narrows the way through. Its flow drops one step: high to normal, normal to low. Low stays low.', 'was partly blocked'],
        noisy: ['Surging', 'The flow out of it surges. The amount stays the same.', 'was surging'],
        gappy: ['Leaking joint', 'A joint draws air and lets go, so the flow out of it sputters.', 'had a leaking joint'],
        rounded: ['Damped', 'Pulses come out softened and spread out. A steady flow passes as it is.', 'was damping the pulses'],
        slow: ['Slow', 'Runs too slowly, so its pulses come out slow.', 'was pulsing too slowly'],
        'short': ['Burst', 'Gives no flow and drains the line that feeds it. Everything else on that line gets one step less.', 'had burst'],
        high: ['Overpressure', 'Its flow rises one step: low to normal, normal to high. High stays high.', 'had too much pressure'],
        trips: ['Lifts early', 'Opens one step below its setting, so it keeps lifting and closing.', 'was lifting early'],
        drift: ['Drifted', 'Reads one step low: high reads normal, normal reads low, low reads nothing.', 'had drifted']
      },
      types: { supply: 'Source', clock: 'Pulser', wire: 'Pipe', 'switch': 'Valve', fuse: 'Safety valve', regulator: 'Pressure regulator', buffer: 'Booster pump',
        filter: 'Surge tank', divider: 'Pulse divider', and: 'Interlock', or: 'Check tee', not: 'Bypass', load: 'Outlet', meter: 'Gauge', limit: 'Relief valve', sensor: 'Flow sensor' },
      lines: { load: 'A tap, vent or outlet: where the water is wanted. Looking is free: you see roughly how much there is, and whether it is steady or unsteady.',
        meter: 'A panel gauge. Looking is free: you see roughly how much there is, and whether it is steady or unsteady.' }
    },
    network: {
      unit: 'traffic', meter: 'link check', scope: 'packet capture', outs: 'endpoints and monitors', steady: 'stable', flicker: 'unstable',
      levels: ['down', 'slow', 'normal', 'fast'], say: ['no traffic', 'slow traffic', 'normal traffic', 'fast traffic'], chip: ['down', 'slow', 'normal', 'fast'],
      shapes: ['steady', 'heartbeat', 'delayed heartbeat', 'jitter', 'packet loss', 'slow heartbeat'],
      glow: ['offline', 'sluggish', 'responsive', 'very fast'],
      modes: {
        dead: ['Down', 'Passes no traffic, whatever comes in.', 'was down'],
        stuck: ['Stuck', 'Sends normal, steady traffic, whatever comes in.', 'was stuck'],
        weak: ['Degraded', 'Its traffic drops one step: fast to normal, normal to slow. Slow stays slow.', 'was slowed down'],
        noisy: ['Jittery', 'Its timing wobbles, so the traffic out of it has jitter.', 'was jittery'],
        gappy: ['Dropping packets', 'It loses packets, so the traffic out of it shows packet loss.', 'was dropping packets'],
        rounded: ['Laggy', 'A heartbeat comes out delayed. Steady traffic passes as it is.', 'was laggy'],
        slow: ['Slow', 'Runs too slowly, so its heartbeat comes out slow.', 'was running slow'],
        'short': ['Flooding', 'Sends nothing on and swamps the link that feeds it. Everything else on that link gets one step less.', 'was flooding'],
        high: ['Too fast', 'Its traffic rises one step: slow to normal, normal to fast. Fast stays fast.', 'was running too fast'],
        trips: ['Throttles early', 'Cuts in one step below its limit, so traffic keeps stopping and starting.', 'was throttling early'],
        drift: ['Drifted', 'Reads one step low: fast reads normal, normal reads slow, slow reads down.', 'had drifted']
      },
      types: { supply: 'Source', clock: 'Heartbeat', wire: 'Link', 'switch': 'Toggle', fuse: 'Failsafe', regulator: 'Traffic shaper', buffer: 'Repeater',
        filter: 'Jitter buffer', divider: 'Rate divider', and: 'Join', or: 'Failover', not: 'Standby', load: 'Endpoint', meter: 'Monitor', limit: 'Rate limiter', sensor: 'Probe' },
      lines: { load: 'A user or a service at the end of the line. Looking is free: you see roughly how fast it is, and whether it is stable or unstable.',
        meter: 'A monitor. Looking is free: you see roughly how fast it is, and whether it is stable or unstable.' }
    },
    process: {
      unit: 'work', meter: 'count check', scope: 'flow trace', outs: 'outputs and tallies', steady: 'steady', flicker: 'uneven',
      levels: ['nothing', 'less than normal', 'a normal amount', 'more than normal'], chip: ['none', 'low', 'normal', 'high'],
      shapes: ['steady', 'batches', 'late batches', 'erratic', 'items going missing', 'slow cycle'],
      glow: ['idle', 'behind', 'on time', 'swamped'],
      modes: {
        dead: ['Stopped', 'Passes nothing on, whatever comes in.', 'had stopped'],
        stuck: ['Rubber-stamping', 'Lets everything through without checking: it sends on a normal, steady amount, whatever comes in.', 'was passing everything without checking'],
        weak: ['Slow', 'What it passes on drops one step: more than normal to normal, normal to less. Less than normal stays as it is.', 'had slowed down'],
        noisy: ['Erratic', 'Work leaves it at an erratic pace. The amount stays the same.', 'was erratic'],
        gappy: ['Losing items', 'Items go missing on the way through.', 'was losing items'],
        rounded: ['Delayed', 'Batches come out late. Steady work passes as it is.', 'was delaying batches'],
        slow: ['Slow cycle', 'Runs its cycle less often, so its batches come out on a slow cycle.', 'was running too seldom'],
        'short': ['Clogging', 'Passes nothing on and clogs the shared queue that feeds it. Everything else on that queue gets one step less.', 'was clogging the queue'],
        high: ['Surging', 'What it passes on rises one step: less than normal to normal, normal to more. More than normal stays as it is.', 'was surging'],
        trips: ['Limit too low', 'Stops work one step below its limit, so work keeps stopping and starting.', 'was stopping work too early'],
        drift: ['Miscounting', 'Counts one step low: more than normal counts as normal, normal as less, less as nothing.', 'was miscounting']
      },
      types: { supply: 'Intake', clock: 'Scheduler', wire: 'Handoff', 'switch': 'Hold', fuse: 'Checkpoint', regulator: 'Leveler', buffer: 'Expediter',
        filter: 'Smoothing queue', divider: 'Batcher', and: 'Sign-off', or: 'Either route', not: 'Backup step', load: 'Output', meter: 'Tally', limit: 'Approval cap', sensor: 'Counter' },
      lines: { load: 'The finished work, where the process delivers. Looking is free: you see roughly how much there is, and whether it is steady or uneven.',
        meter: 'A tally board. Looking is free: you see roughly how much there is, and whether it is steady or uneven.' }
    },
    // A car is electrical, so its words are electrical too, in a mechanic's terms. Wording only, like the others.
    car: {
      unit: 'power', meter: 'multimeter', scope: 'scope', outs: 'lights, gauges and motors', steady: 'steady', flicker: 'stuttering',
      levels: ['no voltage', 'low voltage', 'normal voltage', 'high voltage'], chip: ['none', 'low', 'normal', 'high'],
      shapes: ['steady', 'pulses', 'soft pulses', 'ripple', 'dropouts', 'slow pulses'],
      glow: ['off', 'weak', 'working', 'too strong'],
      modes: {
        dead: ['Open circuit', 'Passes no voltage, whatever comes in: a broken wire, a blown part, a contact gone.', 'had a break in it'],
        stuck: ['Stuck on', 'Gives normal, steady voltage, whatever comes in: a relay welded shut, a switch that will not release.', 'was stuck on'],
        weak: ['Voltage drop', 'Loses one step on the way through: high to normal, normal to low. Corrosion and loose terminals do this.', 'was losing voltage'],
        noisy: ['Electrical noise', 'What comes out of it is rough instead of smooth, which shows as ripple. The level stays the same.', 'was giving rough power'],
        gappy: ['Bad connection', 'A contact keeps breaking for a moment, so what comes out of it has gaps, called dropouts.', 'had a bad connection'],
        rounded: ['Soft pulses', 'Pulses come out soft, with rounded edges. Steady power passes as it is.', 'was softening the pulses'],
        slow: ['Slow', 'Runs too slowly, so its pulses come out slow.', 'was pulsing too slowly'],
        'short': ['Short to ground', 'Gives no voltage and pulls down the line that feeds it. Everything else on that line reads one step lower.', 'had shorted to ground'],
        high: ['Overcharging', 'Its output rises one step: low to normal, normal to high. High stays high.', 'was overcharging'],
        trips: ['Trips early', 'Cuts out one step below its rating, so it keeps tripping and resetting.', 'was tripping early'],
        drift: ['Reads low', 'Reports one step low: high reads normal, normal reads low, low reads nothing.', 'was reading low']
      },
      types: { supply: 'Battery', clock: 'Pulse generator', wire: 'Wire', 'switch': 'Switch', fuse: 'Fuse', regulator: 'Voltage regulator', buffer: 'Relay',
        filter: 'Suppressor', divider: 'Pulse divider', and: 'Interlock relay', or: 'Either-side feed', not: 'Inverting relay', load: 'Motor or lamp', meter: 'Gauge',
        limit: 'Circuit breaker', sensor: 'Sensor' },
      lines: { buffer: 'A small feed switches a full-strength one, so whatever level comes in, {normal} goes out with the same pattern. {none} in still gives {none}, but a {weak} feed before it looks fine after it.',
        load: 'A starter, a fan, a lamp or a radio: what the wiring is there to run. Looking is free: you see roughly how strong it is, and whether it is steady or stuttering.',
        meter: 'A dash gauge or warning light. Looking is free: you see roughly how strong it is, and whether it is steady or stuttering.' }
    },
    // A light aircraft: mostly electrical, so electrical words, in an aircraft mechanic's terms. Wording only.
    aircraft: {
      unit: 'power', meter: 'multimeter', scope: 'scope', outs: 'instruments and lights', steady: 'steady', flicker: 'flickering',
      levels: ['no voltage', 'low voltage', 'normal voltage', 'high voltage'], chip: ['none', 'low', 'normal', 'high'],
      shapes: ['steady', 'pulses', 'soft pulses', 'ripple', 'dropouts', 'slow pulses'],
      glow: ['off', 'weak', 'normal', 'too strong'],
      modes: {
        dead: ['Open circuit', 'Passes no voltage, whatever comes in: a broken wire, a failed part, a contact gone.', 'had a break in it'],
        stuck: ['Stuck on', 'Gives normal, steady voltage, whatever comes in: a relay welded shut, a switch that will not release.', 'was stuck on'],
        weak: ['Voltage drop', 'Loses one step on the way through: high to normal, normal to low. Corroded or loose connections do this.', 'was losing voltage'],
        noisy: ['Electrical noise', 'What comes out of it is rough instead of smooth, which shows as ripple. The level stays the same.', 'was giving rough power'],
        gappy: ['Intermittent', 'A connection keeps breaking for a moment, so what comes out of it has gaps, called dropouts.', 'kept cutting out'],
        rounded: ['Soft pulses', 'Pulses come out soft, with rounded edges. Steady power passes as it is.', 'was softening the pulses'],
        slow: ['Slow', 'Runs too slowly, so its pulses come out slow.', 'was pulsing too slowly'],
        'short': ['Short to ground', 'Gives no voltage and pulls down the bus that feeds it. Everything else on that bus reads one step lower.', 'had shorted to ground'],
        high: ['Overvoltage', 'Its output rises one step: low to normal, normal to high. High stays high.', 'was putting out too much voltage'],
        trips: ['Pops early', 'Opens one step below its rating, so it keeps popping and resetting.', 'was popping early'],
        drift: ['Reads low', 'Reports one step low: high reads normal, normal reads low, low reads nothing.', 'was reading low']
      },
      types: { supply: 'Battery', clock: 'Strobe timer', wire: 'Wire', 'switch': 'Switch', fuse: 'Circuit breaker', regulator: 'Voltage regulator', buffer: 'Relay',
        filter: 'Noise filter', divider: 'Pulse divider', and: 'Interlock', or: 'Bus tie', not: 'Low-voltage warning', load: 'Light or motor', meter: 'Instrument',
        limit: 'Overvoltage relay', sensor: 'Sender' },
      lines: { buffer: 'A small feed switches a full-strength one, so whatever level comes in, {normal} goes out with the same pattern. {none} in still gives {none}, but a {weak} feed before it looks fine after it.',
        load: 'A light, a motor or a pump: what the bus is there to run. Looking is free: you see roughly how strong it is, and whether it is steady or flickering.',
        meter: 'A panel instrument or annunciator. Looking is free: you see roughly how strong it is, and whether it is steady or flickering.' }
    },
    // Phones, laptops and home Wi-Fi gear on a repair bench: electrical, in a repair tech's terms. Wording only.
    phone: {
      unit: 'power', meter: 'multimeter', scope: 'scope', outs: 'screens, lights and speakers', steady: 'steady', flicker: 'flickering',
      levels: ['no power', 'low power', 'normal power', 'too much power'], chip: ['none', 'low', 'normal', 'high'],
      shapes: ['steady', 'pulses', 'soft pulses', 'ripple', 'dropouts', 'slow pulses'],
      glow: ['off', 'dim', 'working', 'too hot'],
      modes: {
        dead: ['Open', 'Passes no power, whatever comes in: a cracked trace, a dead chip, a connector off its pad.', 'was broken'],
        stuck: ['Stuck on', 'Gives normal, steady power, whatever comes in: a button that will not release, a chip latched on.', 'was stuck on'],
        weak: ['Weak', 'Its output drops one step: too much to normal, normal to low. Low stays low.', 'had gone weak'],
        noisy: ['Noisy', 'What comes out of it is rough instead of smooth, which shows as ripple. The level stays the same.', 'was giving rough power'],
        gappy: ['Intermittent', 'A cracked joint keeps losing contact, so what comes out of it has gaps, called dropouts.', 'kept cutting out'],
        rounded: ['Soft pulses', 'Pulses come out soft, with rounded edges. Steady power passes as it is.', 'was softening the pulses'],
        slow: ['Slow', 'Runs too slowly, so its pulses come out slow.', 'was running slow'],
        'short': ['Shorted', 'Gives no power and pulls down the rail that feeds it. Everything else on that rail reads one step lower.', 'had shorted'],
        high: ['Overvoltage', 'Its output rises one step: low to normal, normal to too much. Too much stays too much.', 'was putting out too much voltage'],
        trips: ['Cuts out early', 'Cuts out one step below its rating, so it keeps cutting out and coming back.', 'was cutting out early'],
        drift: ['Reads low', 'Reports one step low: too much reads normal, normal reads low, low reads nothing.', 'was reading low']
      },
      types: { supply: 'Charger', clock: 'Clock crystal', wire: 'Trace', 'switch': 'Button', fuse: 'Fuse', regulator: 'Power chip', buffer: 'Driver chip',
        filter: 'Filter', divider: 'Divider', and: 'Logic gate', or: 'Either-source', not: 'Inverter', load: 'Screen, speaker or radio', meter: 'Indicator',
        limit: 'Thermal cutoff', sensor: 'Sensor' },
      lines: { fuse: 'A safety part. While it is good it passes on what it gets, unchanged, and when it blows it gives {none}.',
        load: 'A screen, a speaker or a radio: what the device is for. Looking is free: you see roughly how strong it is, and whether it is steady or flickering.',
        meter: 'A charge light or an on-screen indicator. Looking is free: you see roughly how strong it is, and whether it is steady or flickering.' }
    },
    // A recipe as a process chain: the signal is how a dish is coming along. Not electrical: no electric word here.
    kitchen: {
      unit: 'cooking', meter: 'taste', scope: 'close look', outs: 'dishes and timers', steady: 'even', flicker: 'uneven',
      levels: ['nothing', 'underdone', 'just right', 'overdone'], say: ['nothing', 'underdone food', 'food done just right', 'overdone food'], chip: ['none', 'under', 'right', 'over'],
      shapes: ['even', 'in batches', 'late', 'lumpy', 'patchy', 'slow to set'],
      glow: ['raw', 'pale', 'just right', 'burnt'],
      modes: {
        dead: ['Missing', 'Gives nothing, whatever comes in: a step left out, an ingredient gone.', 'was missing'],
        stuck: ['Always on', 'Turns out just right and even, whatever it gets, as if nothing before it mattered.', 'was always on'],
        weak: ['Under-done', 'What comes out drops one step: overdone to just right, just right to underdone. Underdone stays underdone.', 'came out under-done'],
        noisy: ['Lumpy', 'What comes out of it is lumpy. How done it is stays the same.', 'was lumpy'],
        gappy: ['Patchy', 'It keeps missing bits, so what comes out of it is patchy.', 'was patchy'],
        rounded: ['Slow to set', 'Food done in batches comes out late. Anything even passes as it is.', 'was slow to set'],
        slow: ['Slow', 'Its timer runs slow, so batches come out slow to set.', 'was running slow'],
        'short': ['Boiled over', 'Gives nothing and starves the burner it shares. Everything else fed from that point gets one step less.', 'had boiled over'],
        high: ['Over-done', 'What comes out rises one step: underdone to just right, just right to overdone. Overdone stays overdone.', 'came out over-done'],
        trips: ['Cuts out early', 'Overflows one step below its setting, so it keeps stopping and starting.', 'was cutting out early'],
        drift: ['Reads low', 'Reads one step low: overdone reads just right, just right reads underdone, underdone reads nothing.', 'was reading low']
      },
      types: { supply: 'Pantry', clock: 'Timer', wire: 'Step', 'switch': 'Burner', fuse: 'Food safety check', regulator: 'Thermostat', buffer: 'Extra heat',
        filter: 'Sieve', divider: 'Portioning', and: 'Combine', or: 'Either pan', not: 'Resting step', load: 'Dish', meter: 'Thermometer', limit: 'Overflow', sensor: 'Probe' },
      // The rhythm shape is written out here ('in batches'): the kitchen's table must not hold the word clock at all.
      lines: { filter: 'Smooths what goes through it: {noisy} comes out {steady}, and food done in batches comes out {rounded}, just as done as before. Anything else passes unchanged.',
        divider: 'Spaces the work out: food done in batches or coming out {rounded} ends up {slow}, just as done as before. Anything else passes unchanged.',
        load: 'A dish going out to the table. Looking is free: you see roughly how it turned out, and whether it is even or uneven.',
        meter: 'A thermometer on the pass. Looking is free: you see roughly how done it is, and whether it is even or uneven.' }
    }
    ,
    // Heating and cooling: the signal is how much heating or cooling arrives. Electrical controls, so electrical
    // words are allowed too. Wording only.
    hvac: {
      unit: 'heat', meter: 'gauge set', scope: 'data logger', outs: 'vents, coils and thermostats', steady: 'steady', flicker: 'cycling',
      levels: ['nothing', 'falling short', 'on target', 'overshooting'], say: ['nothing', 'too little', 'the right amount', 'too much'], chip: ['none', 'short', 'target', 'over'],
      shapes: ['steady', 'on and off', 'slow to respond', 'hunting', 'dropping out', 'long cycles'],
      glow: ['nothing', 'weak', 'full', 'strong'],
      modes: {
        dead: ['Failed', 'Passes nothing on, whatever comes in: a part burnt out, a line blocked, a contact gone.', 'had failed'],
        stuck: ['Stuck on', 'Puts out a steady, on-target amount whatever comes in: a contactor welded shut, a valve stuck open.', 'was stuck on'],
        weak: ['Weak', 'Loses one step on the way through: overshooting to on target, on target to falling short. Dirt, low charge and worn parts do this.', 'had gone weak'],
        noisy: ['Hunting', 'Its output wanders up and down. The amount stays the same.', 'was hunting'],
        gappy: ['Cutting out', 'A contact or a flame keeps dropping out, so its output has gaps.', 'kept cutting out'],
        rounded: ['Sluggish', 'Reacts slowly, so something switched on and off comes out late. A steady output passes as it is.', 'was sluggish'],
        slow: ['Long-cycling', 'Runs its cycle less often, so its cycles come out long.', 'was long-cycling'],
        'short': ['Shorted', 'Gives nothing and pulls down the circuit that feeds it. Everything else on that circuit gets one step less.', 'had shorted'],
        high: ['Running high', 'Its output rises one step: falling short to on target, on target to overshooting. Overshooting stays overshooting.', 'was running high'],
        trips: ['Trips early', 'Opens one step below its setting, so it keeps tripping and resetting.', 'was tripping early'],
        drift: ['Reads low', 'Reports one step low: overshooting reads on target, on target reads falling short, falling short reads nothing.', 'was reading low']
      },
      types: { supply: 'Supply', clock: 'Thermostat call', wire: 'Line', 'switch': 'Switch', fuse: 'Safety limit', regulator: 'Metering valve', buffer: 'Contactor',
        filter: 'Damper', divider: 'Staging', and: 'Interlock', or: 'Either stage', not: 'Backup heat', load: 'Vent or coil', meter: 'Thermostat display',
        limit: 'High limit', sensor: 'Sensor' },
      lines: { load: 'A supply vent, a coil or a room: where the heating or cooling is wanted. Looking is free: you see roughly how much there is, and whether it is steady or cycling.',
        meter: 'A thermostat or a panel display. Looking is free: you see roughly how much there is, and whether it is steady or cycling.' }
    },
    // A patient as a system of body systems: the signal is how well each one is doing its job. Made-up patients
    // for practice, not medical advice. Not electrical. Wording only.
    clinic: {
      unit: 'supply', meter: 'lab test', scope: 'monitor trace', outs: 'signs and vital signs', steady: 'steady', flicker: 'irregular',
      levels: ['absent', 'low', 'normal', 'high'], say: ['nothing', 'a low level', 'a normal level', 'a high level'], chip: ['absent', 'low', 'normal', 'high'],
      shapes: ['steady', 'regular rhythm', 'damped rhythm', 'erratic', 'dropping out', 'slow rhythm'],
      glow: ['absent', 'weak', 'present', 'strong'],
      modes: {
        dead: ['Failed', 'Passes nothing on, whatever comes in: a blockage, a part that has stopped working.', 'had failed'],
        stuck: ['Stuck on', 'Gives a normal, steady output whatever comes in, as if nothing before it mattered.', 'was stuck on'],
        weak: ['Underactive', 'Its output drops one step: high to normal, normal to low. Low stays low.', 'was underactive'],
        noisy: ['Erratic', 'Its output swings up and down. The amount stays the same.', 'was erratic'],
        gappy: ['Intermittent', 'It keeps failing for a moment, so its output drops out.', 'kept cutting out'],
        rounded: ['Sluggish', 'A rhythm comes out damped. A steady output passes as it is.', 'was sluggish'],
        slow: ['Slowed', 'Its rhythm runs slow, so what it sets comes out slow.', 'had slowed'],
        'short': ['Draining', 'Passes nothing on and drains the supply that feeds it. Everything else fed from there gets one step less.', 'was draining the supply'],
        high: ['Overactive', 'Its output rises one step: low to normal, normal to high. High stays high.', 'was overactive'],
        trips: ['Triggers early', 'Reacts one step below its threshold, so it keeps setting off and settling.', 'was triggering early'],
        drift: ['Reads low', 'Reads one step low: high reads normal, normal reads low, low reads absent.', 'was reading low']
      },
      types: { supply: 'Intake', clock: 'Rhythm', wire: 'Pathway', 'switch': 'Trigger', fuse: 'Safeguard', regulator: 'Regulator', buffer: 'Booster',
        filter: 'Filter', divider: 'Divider', and: 'Needs both', or: 'Either route', not: 'Backup', load: 'Sign', meter: 'Vital sign', limit: 'Threshold', sensor: 'Receptor' },
      lines: { load: 'A sign anyone can see: color, breathing, swelling, how the patient feels. Looking is free: you see roughly how much there is, and whether it is steady or irregular.',
        meter: 'A vital sign on the chart: pulse, pressure, temperature. Looking is free: you see roughly how much there is, and whether it is steady or irregular.' }
    },
    // A yard and garden: the signal is how well each plant gets what it needs (water, light, food). Not electrical.
    garden: {
      unit: 'water and food', meter: 'soil test', scope: 'week of readings', outs: 'plants and gauges', steady: 'steady', flicker: 'patchy',
      levels: ['nothing', 'too little', 'enough', 'too much'], chip: ['none', 'little', 'enough', 'much'],
      shapes: ['steady', 'in cycles', 'late cycles', 'erratic', 'gaps', 'slow cycles'],
      glow: ['bare', 'wilting', 'green', 'scorched'],
      modes: {
        dead: ['Cut off', 'Passes nothing on, whatever comes in: a clogged line, a dead root, a closed valve.', 'was cut off'],
        stuck: ['Stuck on', 'Gives a steady, sufficient amount whatever comes in, as if nothing before it mattered.', 'was stuck on'],
        weak: ['Starved', 'Passes one step less: too much to enough, enough to too little. Too little stays too little.', 'was starved'],
        noisy: ['Erratic', 'What comes out of it swings up and down. The amount stays the same.', 'was erratic'],
        gappy: ['Patchy', 'It keeps missing, so what comes out of it has gaps.', 'was patchy'],
        rounded: ['Lagging', 'Cycles come out late. A steady supply passes as it is.', 'was lagging'],
        slow: ['Slow', 'Its cycle runs less often, so what it sets comes out on slow cycles.', 'was running slow'],
        'short': ['Leaking', 'Passes nothing on and drains the line that feeds it. Everything else on that line gets one step less.', 'was leaking'],
        high: ['Giving too much', 'Passes one step more: too little to enough, enough to too much. Too much stays too much.', 'was giving too much'],
        trips: ['Shuts off early', 'Shuts off one step below its setting, so it keeps stopping and starting.', 'was shutting off early'],
        drift: ['Reads low', 'Reads one step low: too much reads enough, enough reads too little, too little reads nothing.', 'was reading low']
      },
      types: { supply: 'Source', clock: 'Timer', wire: 'Line', 'switch': 'Valve', fuse: 'Backflow guard', regulator: 'Pressure regulator', buffer: 'Booster',
        filter: 'Mulch', divider: 'Zone splitter', and: 'Needs both', or: 'Either source', not: 'Backup', load: 'Plant', meter: 'Gauge', limit: 'Rain shutoff', sensor: 'Moisture probe' },
      lines: { load: 'A plant or a bed: what the garden is for. Looking is free: you see roughly how much there is, and whether it is steady or patchy.',
        meter: 'A rain gauge or a meter on the line. Looking is free: you see roughly how much there is, and whether it is steady or patchy.' }
    },
    // Bicycles and motorcycles, the mechanical side: the signal is the force or motion that gets through. Not
    // electrical (a motorcycle's wiring uses the car skin). Wording only.
    bike: {
      unit: 'motion', meter: 'gauge', scope: 'slow turn', outs: 'wheels, brakes and levers', steady: 'smooth', flicker: 'rough',
      levels: ['nothing', 'too little', 'normal', 'too much'], say: ['nothing', 'too little', 'a normal amount', 'too much'], chip: ['none', 'little', 'normal', 'much'],
      shapes: ['smooth', 'clicking in time', 'soft clicks', 'grinding', 'skipping', 'slow clicks'],
      glow: ['nothing', 'weak', 'working', 'too strong'],
      modes: {
        dead: ['Broken', 'Passes nothing on, whatever comes in: a snapped cable, a stripped part, a link gone.', 'was broken'],
        stuck: ['Seized', 'Passes a normal, steady amount whatever comes in, as if the control did nothing.', 'had seized'],
        weak: ['Slack', 'Loses one step on the way through: too much to normal, normal to too little. Stretch and wear do this.', 'had gone slack'],
        noisy: ['Grinding', 'Grit or wear makes it grind. The amount stays the same.', 'was grinding'],
        gappy: ['Skipping', 'It keeps slipping for a moment, so what comes out skips.', 'was skipping'],
        rounded: ['Worn', 'Clicks come out soft. Smooth motion passes as it is.', 'was worn'],
        slow: ['Slow', 'Its rhythm runs slow, so what it sets clicks slowly.', 'was running slow'],
        'short': ['Binding', 'Passes nothing on and drags down the drive that feeds it. Everything else on that drive gets one step less.', 'was binding'],
        high: ['Too tight', 'Passes one step more: too little to normal, normal to too much. Too much stays too much.', 'was too tight'],
        trips: ['Slips early', 'Lets go one step below its setting, so it keeps slipping and catching.', 'was slipping early'],
        drift: ['Reads low', 'Reads one step low: too much reads normal, normal reads too little, too little reads nothing.', 'was reading low']
      },
      types: { supply: 'Drive', clock: 'Cadence', wire: 'Cable', 'switch': 'Lever', fuse: 'Shear pin', regulator: 'Tensioner', buffer: 'Booster',
        filter: 'Damper', divider: 'Reduction', and: 'Needs both', or: 'Either side', not: 'Return spring', load: 'Wheel or brake', meter: 'Indicator', limit: 'Limit screw', sensor: 'Sensor' },
      lines: { load: 'A wheel, a brake or a shifter: what the rider feels. Looking is free: you see roughly how much there is, and whether it is smooth or rough.',
        meter: 'An indicator: a gear number, a pressure dial. Looking is free: you see roughly how much there is, and whether it is smooth or rough.' }
    }
    ,
    // A sentence as a system: each word group passes the sense on to the next, and a reader at the end of a clause
    // notices whether it reads right. The text bench (src/ext/signal-board.js sigTextBoard) shows the parts as the
    // sentence itself. Not electrical. Wording only.
    text: {
      unit: 'meaning', meter: 'read up to here', scope: 'close reading', outs: 'readers', steady: 'smooth', flicker: 'stumbling',
      levels: ['missing', 'reads wrong', 'reads right', 'overdone'], say: ['nothing', 'text that reads wrong', 'good text', 'overdone text'], chip: ['missing', 'wrong', 'right', 'over'],
      shapes: ['plain', 'in rhythm', 'stiff rhythm', 'choppy', 'gaps', 'slow rhythm'],
      glow: ['lost', 'unsure', 'following', 'overloaded'],
      modes: {
        dead: ['Missing', 'Passes nothing on: a word left out, a clause cut short.', 'was missing'],
        stuck: ['Stock phrase', 'Reads right whatever comes before it, as if the words around it did not matter.', 'was a stock phrase'],
        weak: ['Wrong form', 'Reads one step worse than what it gets: right to wrong, overdone to right. The wrong number, case or spelling of a word does this.', 'was the wrong word'],
        noisy: ['Choppy', 'Punctuation breaks the flow, so it reads choppy. The sense stays the same.', 'had the wrong punctuation'],
        gappy: ['Dropped word', 'A small word is missing, so what follows has gaps.', 'was missing a word'],
        rounded: ['Stiff', 'A rhythm comes out stiff. Plain text passes as it is.', 'was stiff'],
        slow: ['Dragging', 'Slows the rhythm, so a list or a beat comes out slow.', 'was dragging'],
        'short': ['Dangling', 'Attaches to nothing of its own, so it gives nothing and drags down the word it hangs on. Everything else fed from there reads one step worse.', 'was dangling'],
        high: ['Overdone', 'Says more than it should: wrong to right, right to overdone. Overdone stays overdone.', 'was overdone'],
        trips: ['Runs on', 'Breaks one step below its limit, so the sentence keeps running on and stopping.', 'was running on'],
        drift: ['Misleads', 'Reports one step worse: overdone reads right, right reads wrong, wrong reads missing.', 'was misleading']
      },
      types: { supply: 'What the writer means', clock: 'Rhythm', wire: 'Word group', 'switch': 'Optional phrase', fuse: 'Must-have word', regulator: 'Set phrase',
        buffer: 'Emphasis', filter: 'Comma pair', divider: 'List', and: 'Agreement', or: 'Either reading', not: 'Contrast word', load: 'Reader', meter: 'Proofreader',
        limit: 'Length limit', sensor: 'Spell check' },
      lines: { wire: 'A group of words that passes the sense on to the next. What comes out is exactly what went in.',
        load: 'A reader at the end of a clause: where a problem is noticed. Looking is free: you see roughly whether it reads right, and whether it is smooth or stumbling.',
        meter: 'A proofreader\'s mark in the margin. Looking is free: you see roughly whether it reads right, and whether it is smooth or stumbling.' }
    }
  };
  // Inspection words (see INSPECTIONS), kept in each skin's table as signoff (the action) and verdicts: for each new
  // verdict, [label, what it means].
  var INSPECT_WORDS = {
    electric: { signoff: 'Sign it off', verdicts: {
      cleared: ['Signed off', 'Nothing was wrong, and you checked enough to prove it.'],
      'cleared-hunch': ['Signed off on a hunch', 'Nothing was wrong, but you signed it off before you had ruled everything out.'],
      missed: ['Missed fault', 'You signed it off with a fault in it. It will fail in service.'],
      'false-alarm': ['False alarm', 'Nothing was wrong. You replaced a good part.'] } },
    plumbing: { signoff: 'Sign off the system', verdicts: {
      cleared: ['Signed off', 'The system was sound, and you checked enough to prove it.'],
      'cleared-hunch': ['Signed off on a hunch', 'The system was sound, but you signed it off before you had ruled everything out.'],
      missed: ['Missed fault', 'You signed off a system with a fault in it. It will let go once it is back in use.'],
      'false-alarm': ['False alarm', 'The system was sound. You replaced a good fitting.'] } },
    network: { signoff: 'Clear the change', verdicts: {
      cleared: ['Change cleared', 'Nothing was wrong, and you tested enough to prove it.'],
      'cleared-hunch': ['Cleared on a hunch', 'Nothing was wrong, but you cleared the change before you had ruled everything out.'],
      missed: ['Missed fault', 'You cleared a change with a fault in it. Users will hit it in production.'],
      'false-alarm': ['False alarm', 'Nothing was wrong. You rolled back a good component.'] } },
    process: { signoff: 'Approve the process', verdicts: {
      cleared: ['Approved', 'The process was sound, and you checked enough to prove it.'],
      'cleared-hunch': ['Approved on a hunch', 'The process was sound, but you approved it before you had ruled everything out.'],
      missed: ['Missed problem', 'You approved a process with a problem in it. It will go wrong with real work.'],
      'false-alarm': ['False alarm', 'The process was sound. You reworked a step that was fine.'] } },
    car: { signoff: 'Release the car', verdicts: {
      cleared: ['Released', 'Nothing was wrong with the car, and you checked enough to prove it.'],
      'cleared-hunch': ['Released on a hunch', 'Nothing was wrong with the car, but you released it before you had ruled everything out.'],
      missed: ['Missed fault', 'You released the car with a fault in it. It will be back on a tow truck.'],
      'false-alarm': ['False alarm', 'Nothing was wrong with the car. You replaced a good part.'] } },
    aircraft: { signoff: 'Sign the logbook', verdicts: {
      cleared: ['Airworthy', 'Nothing was wrong, and you checked enough to prove it.'],
      'cleared-hunch': ['Signed on a hunch', 'Nothing was wrong, but you signed the logbook before you had ruled everything out.'],
      missed: ['Missed defect', 'You signed off an aircraft with a defect in it.'],
      'false-alarm': ['Grounded for nothing', 'Nothing was wrong. You held the flight and replaced a good part.'] } },
    phone: { signoff: 'Hand it back working', verdicts: {
      cleared: ['Passed the check', 'Nothing was wrong with the device, and you checked enough to prove it.'],
      'cleared-hunch': ['Passed on a hunch', 'Nothing was wrong with the device, but you passed it before you had ruled everything out.'],
      missed: ['Missed fault', 'You handed back a device with a fault in it. It will be back on the bench.'],
      'false-alarm': ['Replaced a good part', 'Nothing was wrong with the device. You replaced a part that was fine.'] } },
    kitchen: { signoff: 'Send it out', verdicts: {
      cleared: ['Sent out right', 'Nothing was wrong with the dish, and you checked enough to prove it.'],
      'cleared-hunch': ['Sent out on a hunch', 'Nothing was wrong with the dish, but you sent it out before you had ruled everything out.'],
      missed: ['Sent out wrong', 'You sent out a dish with a problem in it. It will come back from the table.'],
      'false-alarm': ['Remade a good dish', 'Nothing was wrong with the dish. You redid a step that was fine.'] } },
    hvac: { signoff: 'Close out the call', verdicts: {
      cleared: ['Closed out', 'Nothing was wrong with the system, and you checked enough to prove it.'],
      'cleared-hunch': ['Closed out on a hunch', 'Nothing was wrong with the system, but you closed the call before you had ruled everything out.'],
      missed: ['Missed fault', 'You closed out a system with a fault in it. It will quit on the next hot or cold day.'],
      'false-alarm': ['Replaced a good part', 'Nothing was wrong with the system. You replaced a part that was fine.'] } },
    clinic: { signoff: 'Clear the patient', verdicts: {
      cleared: ['Cleared', 'Nothing was wrong, and you checked enough to be sure.'],
      'cleared-hunch': ['Cleared on a hunch', 'Nothing was wrong, but you cleared the patient before you had ruled everything out.'],
      missed: ['Missed finding', 'You cleared a patient with a problem still there. They will be back.'],
      'false-alarm': ['Treated for nothing', 'Nothing was wrong. You treated something that was fine.'] } },
    garden: { signoff: 'Pass the garden', verdicts: {
      cleared: ['Passed', 'Nothing was wrong, and you checked enough to prove it.'],
      'cleared-hunch': ['Passed on a hunch', 'Nothing was wrong, but you passed it before you had ruled everything out.'],
      missed: ['Missed problem', 'You passed a garden with a problem in it. The plants will show it in a week.'],
      'false-alarm': ['Replaced a good part', 'Nothing was wrong. You dug up or replaced something that was fine.'] } },
    bike: { signoff: 'Hand the bike back', verdicts: {
      cleared: ['Ready to ride', 'Nothing was wrong with the bike, and you checked enough to prove it.'],
      'cleared-hunch': ['Handed back on a hunch', 'Nothing was wrong with the bike, but you handed it back before you had ruled everything out.'],
      missed: ['Missed fault', 'You handed back a bike with a fault in it. The rider will find it on the road.'],
      'false-alarm': ['Replaced a good part', 'Nothing was wrong with the bike. You replaced a part that was fine.'] } },
    text: { signoff: 'Approve the text', verdicts: {
      cleared: ['Approved', 'Nothing was wrong with the text, and you checked enough to prove it.'],
      'cleared-hunch': ['Approved on a hunch', 'Nothing was wrong, but you approved it before you had ruled everything out.'],
      missed: ['Missed error', 'You approved text with an error in it. A reader will trip on it.'],
      'false-alarm': ['Edited for nothing', 'Nothing was wrong. You changed words that were fine.'] } }
  };
  (function () { for (var s in INSPECT_WORDS) { SKIN_WORDS[s].signoff = INSPECT_WORDS[s].signoff; SKIN_WORDS[s].verdicts = INSPECT_WORDS[s].verdicts; } })();
  // Sense words (see SENSES), kept in each skin's table as senses: for each sense, [the action, [one phrase per
  // reading, in SENSE_READS order]]. Wording only.
  var SENSE_WORDS = {
    electric: { senses: {
      sound: ['Listen', ['silent', 'a steady hum', 'a pulsing tick', 'a buzz', 'a stutter', 'a click as it pulls in']],
      heat: ['Feel for heat', ['cold', 'warm', 'hot']],
      smell: ['Smell', ['nothing', 'a burnt smell']],
      look: ['Look', ['clean', 'corroded', 'a loose contact', 'blown']] } },
    plumbing: { senses: {
      sound: ['Listen', ['silent', 'a steady flow', 'a rhythmic knock', 'a rumble', 'a sputter', 'a valve clunk']],
      heat: ['Feel the pipe', ['cool', 'warm', 'hot']],
      smell: ['Smell', ['nothing', 'a hot, scorched smell']],
      look: ['Look', ['clean', 'scaled up', 'a weeping joint', 'split open']] } },
    network: { senses: {
      sound: ['Watch the activity light', ['dark', 'steady', 'blinking in rhythm', 'flickering wildly', 'blinking with gaps', 'a relay of handshakes']],
      heat: ['Check the load', ['idle', 'busy', 'overloaded']],
      smell: ['Read the error log', ['clean', 'errors piling up']],
      look: ['Inspect the config', ['in order', 'stale settings', 'a flapping link', 'tripped']] } },
    process: { senses: {
      sound: ['Overhear the floor', ['quiet', 'a steady hum of work', 'work in rounds', 'grumbling', 'stop and start', 'a stamp coming down']],
      heat: ['Gauge the pressure', ['relaxed', 'busy', 'overwhelmed']],
      smell: ['Sense the mood', ['fine', 'burnt out']],
      look: ['Read the paperwork', ['in order', 'out of date', 'half finished', 'voided']] } },
    car: { senses: {
      sound: ['Listen', ['silent', 'running smoothly', 'pulsing', 'buzzing', 'stuttering', 'clicking']],
      heat: ['Feel for heat', ['cold', 'warm', 'too hot to touch']],
      smell: ['Smell', ['nothing', 'burnt insulation']],
      look: ['Look', ['clean', 'green corrosion', 'a loose terminal', 'blown']] } },
    aircraft: { senses: {
      sound: ['Listen', ['silent', 'a steady whine', 'a ticking', 'a buzz', 'a stutter', 'a relay click']],
      heat: ['Feel for heat', ['cold', 'warm', 'hot']],
      smell: ['Smell', ['nothing', 'a hot electrical smell']],
      look: ['Look', ['clean', 'corroded', 'chafed', 'popped']] } },
    phone: { senses: {
      sound: ['Listen', ['silent', 'a steady hum', 'a faint ticking', 'a coil whine', 'crackling', 'a click']],
      heat: ['Feel for heat', ['cool', 'warm', 'too hot to hold']],
      smell: ['Smell', ['nothing', 'a burnt smell']],
      look: ['Look', ['clean', 'corrosion from water', 'a lifted pin', 'a blown fuse']] } },
    kitchen: { senses: {
      sound: ['Listen', ['silence', 'a steady sizzle', 'a sizzle that comes and goes', 'a rolling boil', 'spitting and popping', 'a burner clicking on']],
      heat: ['Feel', ['cool', 'warm', 'too hot to touch']],
      smell: ['Smell', ['nothing unusual', 'burnt']],
      look: ['Look', ['fine', 'dried out', 'half mixed', 'spoiled']] } },
    hvac: { senses: {
      sound: ['Listen', ['silent', 'a steady hum', 'a regular click', 'a rattle', 'a stuttering start', 'a contactor clunk']],
      heat: ['Feel for heat', ['cool', 'warm', 'hot']],
      smell: ['Smell', ['nothing', 'a burnt smell']],
      look: ['Look', ['clean', 'clogged with dirt', 'a loose wire', 'burnt out']] } },
    clinic: { senses: {
      sound: ['Listen with a stethoscope', ['silent', 'steady', 'regular beats', 'a murmur', 'skipped beats', 'a click']],
      heat: ['Feel the skin', ['cool', 'warm', 'hot']],
      smell: ['Notice any odor', ['nothing unusual', 'a sweet, fruity breath']],
      look: ['Look', ['normal', 'pale', 'swollen', 'bruised']] } },
    garden: { senses: {
      sound: ['Listen to the system', ['silent', 'a steady hiss', 'a regular tick', 'sputtering', 'spitting and stopping', 'a valve clunk']],
      heat: ['Feel the soil', ['dry', 'damp', 'soggy']],
      smell: ['Smell the soil', ['earthy', 'sour and rotten']],
      look: ['Look closely', ['healthy', 'yellowing', 'chewed', 'dead']] } },
    bike: { senses: {
      sound: ['Listen while it turns', ['silent', 'a quiet whir', 'a steady tick', 'grinding', 'a skip and a clunk', 'a click']],
      heat: ['Feel for heat', ['cool', 'warm', 'hot']],
      smell: ['Smell', ['nothing', 'hot brake pads']],
      look: ['Look', ['clean', 'rusty', 'frayed', 'snapped']] } },
    text: { senses: {
      sound: ['Read it aloud', ['silence', 'smooth', 'a beat', 'a stumble', 'a skip', 'a catch']],
      heat: ['Feel the tone', ['flat', 'warm', 'heated']],
      smell: ['Sense something off', ['nothing', 'a whiff of jargon']],
      look: ['Scan the page', ['clean', 'smudged', 'a typo', 'struck out']] } }
  };
  // The two opt-in actions (see ASK and COMPARE), kept in each skin's table as ask and compare: [label, what it does].
  var ACTION_WORDS = {
    electric: { ask: ['Ask the customer', 'Ask what they saw. It costs a little time and proves nothing.'],
      compare: ['Check a known-good unit', 'Read the same points on a unit that works. It costs time and a test, and the manual says the same.'] },
    plumbing: { ask: ['Ask the owner', 'Ask what they noticed. It costs a little time and proves nothing.'],
      compare: ['Check a system that works', 'Read the same points on a sound system. It costs time and a test, and the manual says the same.'] },
    network: { ask: ['Ask the users', 'Ask what they ran into. It costs a little time and proves nothing.'],
      compare: ['Check a healthy site', 'Read the same points on a site that works. It costs time and a test, and the runbook says the same.'] },
    process: { ask: ['Ask the team', 'Ask what they saw happen. It costs a little time and proves nothing.'],
      compare: ['Watch a team that runs well', 'Check the same points where the process works. It costs time and a test, and the manual says the same.'] },
    car: { ask: ['Ask the owner', 'Ask when it happens and what it does. It costs a little time and proves nothing.'],
      compare: ['Bring in a known-good car', 'Read the same points on a car that works. It costs time and a test, and the manual says the same.'] },
    aircraft: { ask: ['Ask the pilot', 'Ask what the pilot saw in flight. It costs a little time and proves nothing.'],
      compare: ['Check a sister aircraft', 'Read the same points on an aircraft that works. It costs time and a test, and the manual says the same.'] },
    phone: { ask: ['Ask the customer', 'Ask what happened to it. It costs a little time and proves nothing.'],
      compare: ['Check a known-good unit', 'Read the same points on a unit that works. It costs time and a test, and the manual says the same.'] },
    kitchen: { ask: ['Ask the cook', 'Ask how it was made. It costs a little time and proves nothing.'],
      compare: ['Taste a dish made right', 'Check the same points on a dish that came out right. It costs time and a test, and the recipe says the same.'] },
    hvac: { ask: ['Ask the homeowner', 'Ask when it happens and what it does. It costs a little time and proves nothing.'],
      compare: ['Check a unit that works', 'Read the same points on a system that works. It costs time and a test, and the manual says the same.'] },
    clinic: { ask: ['Take a history', 'Ask the patient what they noticed and when. It costs a little time and proves nothing.'],
      compare: ['Compare with a healthy baseline', 'Check the same points against a healthy result. It costs time and a test, and the reference ranges say the same.'] },
    garden: { ask: ['Ask the gardener', 'Ask what they did and when they noticed. It costs a little time and proves nothing.'],
      compare: ['Check a healthy bed', 'Read the same points in a bed that is doing well. It costs time and a test, and the guide says the same.'] },
    bike: { ask: ['Ask the rider', 'Ask when it happens and what it feels like. It costs a little time and proves nothing.'],
      compare: ['Check a bike that works', 'Read the same points on a bike that rides right. It costs time and a test, and the manual says the same.'] },
    text: { ask: ['Ask the writer', 'Ask what they meant to say. It costs a little time and proves nothing.'],
      compare: ['Check a clean copy', 'Read the same points in a version that reads right. It costs time and a test, and the style guide says the same.'] }
  };
  (function () { for (var s in ACTION_WORDS) { SKIN_WORDS[s].ask = ACTION_WORDS[s].ask; SKIN_WORDS[s].compare = ACTION_WORDS[s].compare; } })();
  function askWord(skin) { var w = skinWords(skin).ask; return w ? w[0] : ''; }
  function askLine(skin) { var w = skinWords(skin).ask; return w ? w[1] : ''; }
  function compareWord(skin) { var w = skinWords(skin).compare; return w ? w[0] : ''; }
  function compareLine(skin) { var w = skinWords(skin).compare; return w ? w[1] : ''; }
  (function () { for (var s in SENSE_WORDS) SKIN_WORDS[s].senses = SENSE_WORDS[s].senses; })();
  function senseName(skin, s) { var w = skinWords(skin).senses, k = SENSES[senseIndex(s)]; return w && k && w[k] ? w[k][0] : ''; }
  function senseWord(skin, s, code) { var w = skinWords(skin).senses, k = SENSES[senseIndex(s)]; return w && k && w[k] ? (w[k][1][code] || '') : ''; }
  function signoffWord(skin) { return skinWords(skin).signoff || ''; }
  function verdictWord(skin, v) { var w = skinWords(skin).verdicts; return w && Object.prototype.hasOwnProperty.call(w, v) ? w[v][0] : ''; }
  function verdictLine(skin, v) { var w = skinWords(skin).verdicts; return w && Object.prototype.hasOwnProperty.call(w, v) ? w[v][1] : ''; }
  // Skins whose vocabulary is electrical: their screens may use electrical words.
  var ELECTRICAL_SKINS = { electric: 1, car: 1, aircraft: 1, phone: 1, hvac: 1 };
  // What each part does, in plain words first, then what that means for the readings. Every claim here is checked
  // against xfer() for every input in test/test-signal-words.js; a skin's own lines must say the same.
  var TYPE_LINES = {
    supply: 'Where everything starts. It puts out {normal}, {steady}, for the parts after it to use.',
    clock: 'Sets the rhythm for the parts after it. It puts out {normal} in this pattern: {clock}.',
    wire: 'Carries what it gets to the next part. What comes out is exactly what went in.',
    'switch': 'A control you can turn on and off. On, it passes on what it gets, unchanged; off, it gives {none}.',
    fuse: 'A safety part. While it is good it passes on what it gets, unchanged, and when it fails it gives {none}.',
    regulator: 'Holds its output at {normal} whatever level comes in, and turns {noisy} into {steady}. Other patterns pass, and {none} in still gives {none}. The parts after it can look fine while its feed is {weak} or {high}.',
    buffer: 'Gives {normal} even from {weak} or {high}, with the same pattern. So a bad feed before it can look fine after it. {none} in still gives {none}.',
    filter: 'Smooths the pattern and keeps it at the same level: {noisy} becomes {steady}, {clock} becomes {rounded}. Anything else passes unchanged.',
    divider: 'Slows a rhythm down: {clock} or {rounded} comes out {slow}, at the same level. Anything else passes unchanged.',
    and: 'Needs both of its inputs: if either has {none}, it gives {none}. Otherwise it gives the lower level of the two. If one input is {steady}, the other one\'s pattern gets through; two patterns give the worse one.',
    or: 'Runs from whichever input is stronger: it gives {none} only when both inputs have {none}. Otherwise it passes on the input with the higher level. On a tie it gives the worse pattern of the two.',
    not: 'A standby that takes over when its input goes away. {none} in gives {normal}, {steady} out, and anything else in gives {none}.',
    limit: 'A cutoff with a setting. At or below the setting it passes on what it gets, unchanged. Above it, it trips and resets over and over, so its output keeps the same level but with this pattern: {gappy}.',
    sensor: 'Reports how much it picks up, always {steady}, so the pattern never gets through. {none} in gives {none}.',
    nand: 'Gives {none} only while every one of its inputs has something. If any input has {none}, it gives {normal}, {steady}.',
    nor: 'Gives {normal}, {steady} only while every one of its inputs has {none}. If any input has something, it gives {none}.',
    xor: 'Gives {normal}, {steady} while exactly one of its two inputs has something. When both do, or neither does, it gives {none}.',
    sel: 'Chooses between two feeds. While its third input, the select line, has {none}, it passes its first input on unchanged; with anything on the select line it passes its second input instead.',
    vote: 'Takes three inputs and gives the middle level of the three, so one input that disagrees with the other two is outvoted. Where inputs tie at that level it takes the worst pattern among them.',
    cmp: 'Compares two levels. It gives {normal}, {steady} while its first input is at a higher level than its second, and {none} otherwise.'
  };
  function skinWords(skin) { return SKIN_WORDS[Object.prototype.hasOwnProperty.call(SKIN_WORDS, skin) ? skin : 'electric']; }
  function sayLevel(skin, l) { return skinWords(skin).levels[l] || skinWords(skin).levels[0]; }
  function sayCode(skin, c) { var W = skinWords(skin); return lvl(c) === 0 ? W.levels[0] : W.levels[lvl(c)] + ', ' + W.shapes[shp(c)]; }
  function sayCoarse(skin, k) { var W = skinWords(skin); return k === 0 ? W.levels[0] : W.levels[k >> 1] + ', ' + (k & 1 ? W.flicker : W.steady); }
  // LOGIC: the gate family's words are the same in every skin (plain words, no unit), unless a skin gives its own.
  var LOGIC_WORDS = {
    types: { nand: 'NAND gate', nor: 'NOR gate', xor: 'XOR gate', sel: 'Selector', vote: 'Voter', cmp: 'Compare' },
    modes: {
      deaf1: ['Ignores input 1', 'Acts as if its first input were not there, and works from the rest.', 'was ignoring its first input'],
      deaf2: ['Ignores input 2', 'Acts as if its second input were not there, and works from the rest.', 'was ignoring its second input'],
      deaf3: ['Ignores input 3', 'Acts as if its third input were not there, and works from the rest.', 'was ignoring its third input'],
      deaf4: ['Ignores input 4', 'Acts as if its fourth input were not there, and works from the rest.', 'was ignoring its fourth input'],
      bridge: ['Bridged inputs', 'Its first two inputs touch, so each one sees the stronger of the two.', 'had bridged inputs']
    }
  };
  (function () {
    for (var sk in SKIN_WORDS) if (Object.prototype.hasOwnProperty.call(SKIN_WORDS, sk)) {
      var W = SKIN_WORDS[sk], k;
      for (k in LOGIC_WORDS.modes) if (!Object.prototype.hasOwnProperty.call(W.modes, k)) W.modes[k] = LOGIC_WORDS.modes[k];
      for (k in LOGIC_WORDS.types) if (!Object.prototype.hasOwnProperty.call(W.types, k)) W.types[k] = LOGIC_WORDS.types[k];
    }
  })();
  function modeWords(skin, m) { var k = typeof m === 'number' ? MODES[m] : m, W = skinWords(skin).modes; return (Object.prototype.hasOwnProperty.call(W, k) && W[k]) || (Object.prototype.hasOwnProperty.call(LOGIC_WORDS.modes, k) && LOGIC_WORDS.modes[k]) || null; }
  function typeName(skin, t) { return skinWords(skin).types[t] || (Object.prototype.hasOwnProperty.call(LOGIC_WORDS.types, t) ? LOGIC_WORDS.types[t] : ''); }
  // A gate with more than two inputs (see LOGIC) is described for any number of them, in every skin.
  var TYPE_LINES_WIDE = {
    and: 'Needs every one of its inputs: if any has {none}, it gives {none}. Otherwise it gives the lowest level among them, and the worst pattern.',
    or: 'Runs from whichever input is strongest: it gives {none} only when every input has {none}. Otherwise it gives the highest level among them, and of the inputs at that level the worst pattern.'
  };
  function typeLine(skin, t, nIns) {
    var W = skinWords(skin), tpl = (nIns > 2 && Object.prototype.hasOwnProperty.call(TYPE_LINES_WIDE, t) ? TYPE_LINES_WIDE[t] : W.lines[t] || TYPE_LINES[t]) || '', i;
    var fill = {};
    // A level as a thing a part can have or give: 'no traffic', where the reading alone says 'down'.
    for (i = 0; i < 4; i++) fill[LEVELS[i]] = (W.say || W.levels)[i];
    for (i = 0; i < 6; i++) fill[SHAPES[i]] = W.shapes[i];
    var s = tpl.replace(/\{(\w+)\}/g, function (m, k) { return fill[k] || m; });
    return s.replace(/(^|[.] )([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); });
  }
  function modeName(skin, m) { var w = modeWords(skin, m); return w ? w[0] : ''; }
  function modeLine(skin, m) { var w = modeWords(skin, m); return w ? w[1] : ''; }
  function modePast(skin, m) { var w = modeWords(skin, m); return w ? w[2] : ''; }

  /* ---------- the manual ---------- */
  function asC(x) { return x && x.hyps ? x : compile(x); }
  function expected(rigOrC) {
    var C = asC(rigOrC), out = { switches: C.sw.slice(), points: bits(C.probeBase).filter(function (p) { return p < C.n; }), settings: [] };
    for (var c = 0; c < C.nCfg; c++) {
      var on = [], codes = [];
      for (var s = 0; s < C.sw.length; s++) on.push((c >> s) & 1);
      for (var p = 0; p < C.n; p++) codes.push(C.healthy[c * C.n + p]);
      out.settings.push({ cfg: c, on: on, start: c === C.cfg0, codes: codes });
      // A sense rig: the healthy reading at every sense point, in the order of out.sensePoints.
      if (C.senses) out.settings[c].senses = Array.prototype.slice.call(C.senHealthy, c * C.nSP, (c + 1) * C.nSP);
    }
    if (C.senses) {
      out.sensePoints = C.spts.map(function (pt) { return pt.m >= 0 ? { m: pt.m, s: pt.s } : { p: pt.p, s: pt.s }; });
      out.free = C.freeS.slice();
    }
    // needs[p]: the modules to open, outermost first, before part p can be probed (empty: probeable from the start).
    out.needs = [];
    for (var q = 0; q < C.n; q++) {
      var nd = [], mq = C.modOf[q];
      if (mq >= 0) {
        // A port of a module is a port of every module inside it, so the modules where q is no port are the outer
        // part of the chain: open those, outermost first.
        var chain = [mq].concat(C.mods[mq].anc);
        for (var z = chain.length - 1; z >= 0; z--) if (!((C.mods[chain[z]].ports >> q) & 1)) nd.push(chain[z]);
      }
      out.needs.push(nd);
    }
    return out;
  }
  function manual(rigOrC) {
    var C = asC(rigOrC), R = C.rig, M = R.modules || [], out = { title: R.title || '', story: R.story || '', modules: [], parts: [] }, i;
    for (i = 0; i < M.length; i++) {
      var I = C.mods[i];
      out.modules.push({ id: M[i].id, name: M[i].name, line: M[i].line, parts: M[i].parts.slice(), ports: bits(I.ports),
        sub: I.sub.slice(), parent: I.parent, depth: I.depth, inside: bits(I.mask), swap: swapCost(C, i),
        bill: { open: C.bill.open[i], swap: { min: C.bill.swap[i].min, usd: C.bill.swap[i].usd } } });
    }
    for (i = 0; i < C.n; i++) {
      var P = R.parts[i], code = C.healthy[C.cfg0 * C.n + i], mo = C.modOf[i];
      var e = { i: i, name: P.n, type: P.t, typeName: PARTS2[P.t].name, typeLine: PARTS2[P.t].line, module: mo,
        expected: code, expectedName: sigName(code), modes: modesFor(P.t, R, mainIns(P)).map(function (m) { return MODES[m]; }),
        depth: mo < 0 ? 0 : C.mods[mo].depth };
      if (P.t === 'limit') e.max = P.max || 2;
      e.fix = { min: C.bill.fix[i].min, usd: C.bill.fix[i].usd };
      out.parts.push(e);
    }
    out.bill = { rate: C.bill.rate, time: { meter: C.bill.time.meter, scope: C.bill.time.scope, flip: C.bill.time.flip, reach: C.bill.time.reach } };
    if (C.inspect) out.inspect = true;              // only when set: other manuals are unchanged
    if (C.limit !== null) out.limit = C.limit;
    if (C.portions !== null) out.portions = C.portions;
    if (C.questions) { out.questions = C.questions; out.bill.time.ask = C.bill.time.ask; }   // only when set (see ASK)
    if (C.compare) { out.compare = true; out.bill.time.compare = C.bill.time.compare; }
    // A sense rig: each part's and module's healthy sense readings at the start, [{ s, code, free }].
    if (C.senses) {
      out.senses = true; out.bill.time.sense = C.bill.time.sense;
      var b0 = C.cfg0 * C.nSP;
      for (i = 0; i < C.nSP; i++) {
        var pt = C.spts[i], tgt = pt.m >= 0 ? out.modules[pt.m] : out.parts[pt.p];
        (tgt.senses = tgt.senses || []).push({ s: pt.s, code: C.senHealthy[b0 + i], free: C.freeS.indexOf(i) >= 0 });
      }
    }
    return out;
  }

  /* ---------- validation ---------- */
  function nm(rig, i) { return (rig.parts[i] && rig.parts[i].n) || ('Part ' + (i + 1)); }
  function structure(rig) {
    var errs = [];
    if (!rig || !Array.isArray(rig.parts)) return ['A rig needs parts.'];
    var P = rig.parts, i, j, used = {}, src = 0, outs = 0, sw = 0;
    if (P.length > LIMITS2.parts) return ['Too many parts. The limit is ' + LIMITS2.parts + '.'];
    for (i = 0; i < P.length; i++) {
      var p = P[i], all = p.i || [], nsu = nSup(p), ins = all.slice(0, Math.max(0, all.length - nsu));
      if (TYPES2.indexOf(p.t) < 0) { errs.push(nm(rig, i) + ' is not a known kind of part.'); continue; }
      if (nsu) {
        if (nsu > MAX_SUPPORTS || nsu > all.length || INS2[p.t] === 0) errs.push(nm(rig, i) + ' cannot take those supports.');
        else for (j = all.length - nsu; j < all.length; j++) if (all.indexOf(all[j]) !== j) { errs.push(nm(rig, i) + ' has a support wired to a part that already feeds it.'); break; }
      }
      if (p.t === 'supply' || p.t === 'clock') src++;
      if (isOut(p.t)) outs++;
      if (p.t === 'switch') sw++;
      if (INSMAX[p.t] > 2) {
        if (ins.length < INS2[p.t] || ins.length > INSMAX[p.t]) errs.push(nm(rig, i) + (INS2[p.t] === INSMAX[p.t] ? ' needs three input wires.' : ' needs two to four input wires.'));
        else for (j = 0; j < ins.length; j++) if (ins.indexOf(ins[j]) !== j) { errs.push(nm(rig, i) + (ins.length === 2 ? ' has both inputs wired to the same part.' : ' has two inputs wired to the same part.')); break; }
      } else {
        if (ins.length !== INS2[p.t]) errs.push(nm(rig, i) + (INS2[p.t] === 2 ? ' needs two input wires.' : INS2[p.t] ? ' needs one input wire.' : ' takes no input.'));
        if (ins.length === 2 && ins[0] === ins[1]) errs.push(nm(rig, i) + ' has both inputs wired to the same part.');
      }
      for (j = 0; j < all.length; j++) {
        var s = all[j];
        if (!isInt(s, 0, P.length) || isOut(P[s].t) || !(P[s].x < p.x)) errs.push(nm(rig, i) + ' is wired to something it cannot take a feed from.');
        else used[s] = 1;
      }
    }
    for (i = 0; i < P.length; i++) if (TYPES2.indexOf(P[i].t) >= 0 && !isOut(P[i].t) && !used[i]) errs.push(nm(rig, i) + ' feeds nothing. Wire its output onward, or delete it.');
    var M = rig.modules || [], inMod = {};
    if (M.length > LIMITS2.modules) errs.unshift('Too many modules. The limit is ' + LIMITS2.modules + '.');
    for (i = 0; i < M.length; i++) {
      var hasSub = M[i] && Array.isArray(M[i].sub) && M[i].sub.length > 0;
      if (!M[i] || !Array.isArray(M[i].parts) || (!M[i].parts.length && !hasSub)) { errs.push('Module ' + (i + 1) + ' holds no parts.'); continue; }
      for (j = 0; j < M[i].parts.length; j++) {
        var q = M[i].parts[j];
        if (!isInt(q, 0, P.length)) errs.push('Module ' + (M[i].name || i + 1) + ' names a part that does not exist.');
        else if (inMod[q] !== undefined) errs.push(nm(rig, q) + ' is in two modules.');
        else inMod[q] = i;
      }
    }
    var treeErr = moduleTree(M);
    if (treeErr) errs.push(treeErr);
    for (i = 0; i < P.length; i++) if (P[i].t === 'limit' && P[i].max !== undefined && !isInt(P[i].max, 1, 4)) errs.push(nm(rig, i) + ' needs a setting from weak to high.');
    if (sw > LIMITS2.switches) errs.unshift('Too many switches. The limit is ' + LIMITS2.switches + '.');
    if (!outs) errs.unshift('Add a load or a meter. Solvers need something to watch.');
    if (!src) errs.unshift('Add a supply or a clock. Nothing flows without one.');
    return errs;
  }
  // The nesting tree of a module list: null when sound, else what is wrong (a child that does not exist, a module
  // nested in itself or in two parents, a cycle, or more than MAX_DEPTH levels).
  function moduleTree(M) {
    var parent = [], i, j;
    for (i = 0; i < M.length; i++) parent.push(-1);
    for (i = 0; i < M.length; i++) {
      var sb = (M[i] && M[i].sub) || [];
      if (!Array.isArray(sb)) return 'Module ' + (i + 1) + ' lists its inner modules wrongly.';
      for (j = 0; j < sb.length; j++) {
        var c = sb[j];
        if (!isInt(c, 0, M.length)) return 'Module ' + (i + 1) + ' holds a module that does not exist.';
        if (c === i) return 'Module ' + (i + 1) + ' cannot hold itself.';
        if (parent[c] >= 0) return 'Module ' + (c + 1) + ' is inside two modules.';
        parent[c] = i;
      }
    }
    for (i = 0; i < M.length; i++) {
      var d = 1, a = parent[i];
      while (a >= 0) { if (++d > M.length) return 'Modules ' + (i + 1) + ' and ' + (a + 1) + ' hold each other.'; a = parent[a]; }
      if (d > MAX_DEPTH) return 'Module ' + (i + 1) + ' is nested too deep. Three levels is the limit.';
    }
    return null;
  }
  function obsSignature(C, h) {
    var s = C.hyps[h].sig, out = '';
    for (var i = 0; i < s.length; i++) if ((C.probeBase >> (i % C.n)) & 1) out += String.fromCharCode(48 + s[i]);
    // A sense rig: every sense point can be read at some time (parts once their modules are open, a module before).
    if (C.senses) { var r = C.hyps[h].sen; out += '|'; for (i = 0; i < r.length; i++) out += String.fromCharCode(48 + r[i]); }
    return out;
  }
  // Does hypothesis h show on a free reading (a load, a gauge or a free sense) in the starting setting?
  function showsFree(C, h) {
    var T = C.hyps[h].sig, b0 = C.cfg0 * C.n, i;
    for (i = 0; i < C.free.length; i++) if (coarse(T[b0 + C.free[i]]) !== coarse(C.healthy[b0 + C.free[i]])) return true;
    if (C.senses) {
      var r = C.hyps[h].sen, s0 = C.cfg0 * C.nSP;
      for (i = 0; i < C.freeS.length; i++) if (r[s0 + C.freeS[i]] !== C.senHealthy[s0 + C.freeS[i]]) return true;
    }
    return false;
  }
  // The free-sense list of a sense rig: null when sound, else what is wrong.
  function freeErrors(rig) {
    if (rig.free === undefined || rig.free === null) return null;
    if (!Array.isArray(rig.free)) return 'The free senses must be a list.';
    for (var i = 0; i < rig.free.length; i++) {
      var f = rig.free[i], s = f ? senseIndex(f.s) : -1;
      if (!obj(f) || !isInt(f.p, 0, rig.parts.length) || s < 0) return 'Free sense ' + (i + 1) + ' must name a part and a sense.';
      if (!senseOk(rig.parts[f.p].t, s)) return 'Free sense ' + (i + 1) + ': ' + SENSES[s] + ' does not apply to ' + nm(rig, f.p) + '.';
    }
    return null;
  }
  // validate() adds the bill's par: parBill (see parBillOf) and swapBill (see swapBillOf), null when the rig is not ok.
  // The generator checks rigs without them (check(rig, budget, false)), so it is no slower and its output unchanged.
  function validate(rig, budget) {
    var res = check(rig, budget, true);
    if (!res.ok) { res.parBill = null; res.swapBill = null; }
    return res;
  }
  function check(rig, budget, withBill) {
    var res = { ok: false, errors: structure(rig), par: null, exact: true, suspects0: 0, hyps0: 0, C: null, line: [], nodes: 0 };
    if (res.errors.length) return res;
    var insp = !!rig.inspect, i;
    if (rig.portions !== undefined && rig.portions !== null && portionsOf(rig) === null) { res.errors.push('The portions must be a whole number, from 1 to ' + PORTIONS_MAX + '.'); return res; }
    if (rig.limit !== undefined && rig.limit !== null && limitOf(rig) === null) { res.errors.push('The time limit must be whole minutes, from 1 to ' + LIMIT_MAX + '.'); return res; }
    if (!rig.fault && !insp) { res.errors.push('Choose which part is broken, and how.'); return res; }
    if (rig.fault && (!isInt(rig.fault[0], 0, rig.parts.length) || !modeOk(rig.parts[rig.fault[0]].t, rig.fault[1], rig, mainIns(rig.parts[rig.fault[0]])))) { res.errors.push('That part cannot fail that way.'); return res; }
    if (!rig.fault && rig.kills !== undefined && rig.kills !== null) { res.errors.push('Nothing is broken here, so nothing can kill a replacement. Remove the comeback links.'); return res; }
    var kErr = rig.fault ? killErrors(rig) : null;
    if (kErr) { res.errors.push(kErr); return res; }
    var fErr = freeErrors(rig);
    if (fErr) { res.errors.push(fErr); return res; }
    var C = compile(rig);
    res.C = C;
    if (C.trueH < 0) { res.errors.push('That fault could never change anything here. Break a different part, or break it another way.'); return res; }
    // An inspection needs no symptom at the start: you have to look (see INSPECTIONS).
    if (!insp) {
      if (!showsFree(C, C.trueH)) { res.errors.push('Nothing looks wrong at the start. Set the switches so a load or a meter shows the problem.'); return res; }
    }
    var G = newGame(C), H = G.H, groups = {};
    res.suspects0 = G.suspects0; res.hyps0 = H.length;
    // Two opening hypotheses that read the same everywhere, under every setting, with every module open, can never
    // be told apart; proof would be impossible.
    for (i = 0; i < H.length; i++) {
      var sg = obsSignature(C, H[i]);
      if (groups[sg] !== undefined) {
        var x = C.hyps[groups[sg]], y = C.hyps[H[i]];
        if (x.p < 0 || y.p < 0) {
          var z = x.p < 0 ? y : x;
          res.errors.push(nm(rig, z.p) + ' (' + MODES[z.m] + ') never shows anywhere a test can look, so no inspection could find it. Unseal a part, or add a meter where it shows.');
          return res;
        }
        res.errors.push(nm(rig, x.p) + ' (' + MODES[x.m] + ') and ' + nm(rig, y.p) + ' (' + MODES[y.m] + ') could never be told apart. Unseal a part, or add a meter that separates them.');
        return res;
      }
      groups[sg] = H[i];
    }
    var st0 = { cfg: C.cfg0, met: 0, sco: 0, opn: 0, sen: quickSen(C, 0, []) };
    var sol = solve(C, H, st0, budget);
    res.par = sol.par; res.exact = sol.exact; res.nodes = sol.nodes; res.line = sol.line(C.trueH);
    res.ok = res.par < 90;
    if (!res.ok) res.errors.push('This rig is too tangled to solve. Simplify it.');
    if (res.ok && withBill) { res.parBill = parBillOf(C, budget); res.swapBill = swapBillOf(C, budget); }
    // Portions must cover every line of the par-bill strategy (see PORTIONS).
    if (res.ok && withBill && C.portions !== null) {
      res.needPortions = res.parBill ? res.parBill.needPortions : null;
      if (res.needPortions === null || res.needPortions === undefined) { res.ok = false; res.errors.push('This rig is too tangled to count portions for. Simplify it, or remove the portions.'); }
      else if (C.portions < res.needPortions) { res.ok = false; res.errors.push('There are too few portions (' + C.portions + '). Proving the fault can take ' + res.needPortions + '. Give it at least ' + res.needPortions + '.'); }
    }
    // A time limit must leave room for every line of the par-bill strategy (see TIME LIMIT).
    if (res.ok && withBill && C.limit !== null) {
      res.needMin = res.parBill ? res.parBill.needMin : null;
      if (res.needMin === null) { res.ok = false; res.errors.push('This rig is too tangled to time. Simplify it, or remove the time limit.'); }
      else if (C.limit < res.needMin) { res.ok = false; res.errors.push('The time limit (' + C.limit + ' min) is shorter than a full check needs (' + res.needMin + ' min). Give it at least ' + res.needMin + ' minutes.'); }
    } else if (res.ok && withBill && C.inspect && res.parBill) res.needMin = res.parBill.needMin;
    return res;
  }
  function billPar(rigOrC, budget) { return parBillOf(asC(rigOrC), budget); }
  // The comeback links of a sound rig with a valid fault: null when sound, else what is wrong (see COMEBACKS).
  function killErrors(rig) {
    if (rig.kills === undefined || rig.kills === null) return null;
    var K = rig.kills, M = rig.modules || [], seen = {}, i;
    if (!Array.isArray(K)) return 'The comeback links must be a list.';
    if (K.length > MAX_KILLS) return 'Too many comeback links. The limit is ' + MAX_KILLS + '.';
    var f = rig.fault[0], down = stressed(rig, f, rig.fault[1]), MI = moduleInfo(rig);
    for (i = 0; i < K.length; i++) {
      var k = K[i], hasP = !!k && k.p !== undefined && k.p !== null, hasM = !!k && k.m !== undefined && k.m !== null;
      if (!k || typeof k !== 'object' || hasP === hasM) return 'Comeback link ' + (i + 1) + ' must name one part or one module.';
      if (hasP && !isInt(k.p, 0, rig.parts.length)) return 'Comeback link ' + (i + 1) + ' names a part that does not exist.';
      if (hasM && !isInt(k.m, 0, M.length)) return 'Comeback link ' + (i + 1) + ' names a module that does not exist.';
      var key = hasP ? 'p' + k.p : 'm' + k.m;
      if (seen[key]) return 'Comeback link ' + (i + 1) + ' repeats another one.';
      seen[key] = 1;
      if (hasP) {
        if (k.p === f) return nm(rig, f) + ' is the broken part itself: replacing it fixes the job, so it cannot come back.';
        if (!((down >> k.p) & 1)) return nm(rig, k.p) + ' does not come after the fault, so the fault cannot kill its replacement.';
      } else {
        var mn = M[k.m].name || ('Module ' + (k.m + 1));
        if ((MI.mods[k.m].mask >> f) & 1) return mn + ' holds the broken part: swapping it fixes the job, so it cannot come back.';
        if (!(MI.mods[k.m].mask & down)) return mn + ' does not come after the fault, so the fault cannot kill its replacement.';
      }
    }
    return null;
  }

  /* ---------- sanitize + share codes (anything decoded is untrusted) ---------- */
  function tidy(ch) {
    var c = ch.charCodeAt(0);
    if (c < 32 || c === 127) return ' ';
    return c === 0x200B || (c >= 0x202A && c <= 0x202E) || (c >= 0x2066 && c <= 0x2069) || c === 0xFEFF ? '' : ch;
  }
  function str(s, max) { return typeof s === 'string' ? s.replace(/[^ -~]/g, tidy).replace(/\s+/g, ' ').trim().slice(0, max) : ''; }
  // The bill's optional fields: keep each listed key that is a whole number in range (numeric strings from a share
  // code or a form are read as numbers), drop the rest; null when nothing is left.
  var TIME_RANGES = { meter: [1, BILL_LIMITS.act], scope: [1, BILL_LIMITS.act], flip: [1, BILL_LIMITS.act], reach: [0, BILL_LIMITS.act],
    sense: [1, BILL_LIMITS.act], ask: [0, BILL_LIMITS.act], compare: [1, BILL_LIMITS.act] };
  function costFields(x, ranges) {
    if (!obj(x)) return null;
    var out = null;
    for (var k in ranges) {
      if (x[k] === undefined || x[k] === null || x[k] === '') continue;
      var v = Number(x[k]);
      if (inRange(v, ranges[k][0], ranges[k][1])) { if (!out) out = {}; out[k] = v; }
    }
    return out;
  }
  function sanitize2(r) {
    try {
      if (!r || typeof r !== 'object' || !Array.isArray(r.parts)) return null;
      var n = r.parts.length, i, j;
      if (n < 2 || n > LIMITS2.parts) return null;
      var parts = [], seen = {}, maxX = 0, maxY = 0;
      for (i = 0; i < n; i++) {
        var p = r.parts[i];
        if (!p || typeof p !== 'object' || typeof p.t !== 'string' || TYPES2.indexOf(p.t) < 0) return null;
        var x = Number(p.x), y = Number(p.y);
        if (!isInt(x, 0, LIMITS2.cols) || !isInt(y, 0, LIMITS2.rows) || seen[x + ',' + y]) return null;
        seen[x + ',' + y] = 1;
        if (p.i !== undefined && !Array.isArray(p.i)) return null;
        var ins = Array.isArray(p.i) ? p.i.map(Number) : [];
        var su = null;
        if (p.u !== undefined && p.u !== null) {
          if (!Array.isArray(p.u) || p.u.length > MAX_SUPPORTS || p.u.length > ins.length) return null;
          su = p.u.map(function (k) { return typeof k === 'string' ? SUPPORT_KINDS.indexOf(k) : Number(k); });
          for (j = 0; j < su.length; j++) if (!isInt(su[j], 0, SUPPORT_KINDS.length)) return null;
          if (!su.length) su = null;
        }
        if (ins.length - (su ? su.length : 0) > INSMAX[p.t]) return null;
        var q = { t: p.t, x: x, y: y, n: str(p.n, LIMITS2.label) || PARTS2[p.t].name, i: ins };
        if (su) q.u = su;
        if (p.t === 'switch') q.on = p.on ? 1 : 0;
        if (p.t === 'limit') {
          if (p.max === undefined || p.max === null) q.max = 2;
          else { q.max = Number(p.max); if (!isInt(q.max, 1, 4)) return null; }
        }
        if (p.s && !isOut(p.t)) q.s = 1;
        if (p.b && !isOut(p.t) && !q.s) q.b = 1;
        var pf = costFields(p.fix, { min: [0, BILL_LIMITS.min], usd: [0, BILL_LIMITS.usd] });
        if (pf) q.fix = pf;
        parts.push(q);
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
      for (i = 0; i < n; i++) for (j = 0; j < parts[i].i.length; j++) {
        var s = parts[i].i[j];
        if (!isInt(s, 0, n) || isOut(parts[s].t) || parts[s].x >= parts[i].x) return null;
      }
      var mods = [];
      if (r.modules !== undefined && r.modules !== null) {
        if (!Array.isArray(r.modules) || r.modules.length > LIMITS2.modules) return null;
        var owner = {}, ids = Object.create(null);   // no prototype: an id of 'constructor' is not a repeat, two of '__proto__' are
        for (i = 0; i < r.modules.length; i++) {
          var M = r.modules[i];
          var sub = null;
          if (M && M.sub !== undefined && M.sub !== null) {
            if (!Array.isArray(M.sub) || M.sub.length > LIMITS2.modules) return null;
            sub = M.sub.map(Number);
            for (j = 0; j < sub.length; j++) if (!isInt(sub[j], 0, r.modules.length)) return null;
            if (!sub.length) sub = null;
          }
          if (!M || typeof M !== 'object' || !Array.isArray(M.parts) || (!M.parts.length && !sub) || M.parts.length > n) return null;
          var mp = [];
          for (j = 0; j < M.parts.length; j++) {
            var k = Number(M.parts[j]);
            if (!isInt(k, 0, n) || owner[k] !== undefined) return null;     // missing parts and overlaps are refused
            owner[k] = i; mp.push(k);
          }
          mp.sort(function (a, b) { return a - b; });
          var id = str(M.id, LIMITS2.mid) || ('M' + (i + 1));
          if (ids[id]) return null;
          ids[id] = 1;
          var mo = { id: id, name: str(M.name, LIMITS2.mname) || ('Module ' + (i + 1)), line: str(M.line, LIMITS2.mline), parts: mp };
          if (sub) mo.sub = sub;
          var mOpen = costFields(M.open, { min: [1, BILL_LIMITS.min] }), mSwap = costFields(M.swap, { min: [0, BILL_LIMITS.min], usd: [0, BILL_LIMITS.usd] });
          if (mOpen) mo.open = mOpen;
          if (mSwap) mo.swap = mSwap;
          mods.push(mo);
        }
        if (moduleTree(mods)) return null;           // cycles, a child in two parents, depth over three
      }
      var out = { v: 2, title: str(r.title, LIMITS2.title) || 'Untitled system', story: str(r.story, LIMITS2.story), author: str(r.author, LIMITS2.author),
        cols: maxX + 1, rows: maxY + 1, parts: parts, modules: mods, fault: null };
      if (r.modes2) out.modes2 = 1;
      if (r.modes3) out.modes3 = 1;
      var shop = costFields(r.shop, { rate: [1, BILL_LIMITS.rate] }), time = costFields(r.time, TIME_RANGES);
      if (shop) out.shop = shop;
      if (time) out.time = time;
      if (Array.isArray(r.fault) && r.fault.length === 2) {
        var fp = Number(r.fault[0]), fm = modeIndex(typeof r.fault[1] === 'string' ? r.fault[1] : Number(r.fault[1]));
        if (isInt(fp, 0, n) && fm >= 0 && modeOk(parts[fp].t, fm, out, mainIns(parts[fp]))) out.fault = [fp, fm];
      }
      // Comeback links: a malformed list, or a link to nothing, refuses the rig; repeats are dropped. Whether each
      // target is downstream of the fault is validate's question.
      if (r.kills !== undefined && r.kills !== null) {
        if (!Array.isArray(r.kills) || r.kills.length > MAX_KILLS) return null;
        var kills = [], kseen = {};
        for (i = 0; i < r.kills.length; i++) {
          var kl = r.kills[i];
          if (!obj(kl)) return null;
          var hp = kl.p !== undefined && kl.p !== null, hm = kl.m !== undefined && kl.m !== null;
          if (hp === hm) return null;
          var kv = Number(hp ? kl.p : kl.m);
          if (!isInt(kv, 0, hp ? n : mods.length)) return null;
          var kk = (hp ? 'p' : 'm') + kv;
          if (kseen[kk]) continue;
          kseen[kk] = 1;
          kills.push(hp ? { p: kv } : { m: kv });
        }
        if (kills.length) out.kills = kills;
      }
      // An inspection, and a time limit (an invalid limit is dropped, like the bill's fields).
      if (r.inspect) out.inspect = 1;
      var lim = costFields(r.limit, { min: [1, LIMIT_MAX] });
      if (lim) out.limit = lim;
      if (inRange(r.portions, 1, PORTIONS_MAX)) out.portions = r.portions;       // PORTIONS: an invalid count is dropped
      // Senses (see SENSES): the flag, and the free list (a malformed list or entry refuses the rig, repeats are
      // dropped, a sense is kept as its index; whether it applies to the part is validate's question).
      if (r.senses) out.senses = 1;
      if (r.free !== undefined && r.free !== null) {
        if (!Array.isArray(r.free) || r.free.length > n * SENSES.length) return null;
        var free = [], fseen = {};
        for (i = 0; i < r.free.length; i++) {
          var fr = r.free[i];
          if (!obj(fr)) return null;
          var fpp = Number(fr.p), fs = senseIndex(typeof fr.s === 'string' ? fr.s : Number(fr.s));
          if (!isInt(fpp, 0, n) || fs < 0) return null;
          if (fseen[fpp * 4 + fs]) continue;
          fseen[fpp * 4 + fs] = 1;
          free.push({ p: fpp, s: fs });
        }
        out.free = free;
      }
      // Ask and compare (see ASK and COMPARE): a question count out of range is dropped, compare is a flag.
      var nq = typeof r.questions === 'number' || (typeof r.questions === 'string' && r.questions !== '') ? Number(r.questions) : 0;
      if (inRange(nq, 1, QUESTIONS_MAX)) out.questions = nq;
      if (r.compare) out.compare = 1;
      return out;
    } catch (e) { return null; }
  }
  function b64u(s) {
    var bytes = new TextEncoder().encode(s), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64u(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  // KSG1.<base64url of [1, title, story, author, faultPart, faultMode, parts, modules]>
  //   part: [typeIndex, x, y, name, flags (1 on, 2 sealed, 4 buried, 8 * max for a limit whose max is not 2), ...inputs]
  //   module: [id, name, line, [parts]] or, nested, [id, name, line, [parts], [sub]]
  //   an extended rig (rig.modes2) appends a ninth element, 1. Old codes have none of these and decode as before.
  //   then the bill's fields (tenth, 0 when none) and the comeback links (eleventh), each only when needed.
  //   An inspection or a time limit appends a twelfth, { i: 1, l: minutes } (the eleventh is then [] without kills).
  function encode2(rig) {
    var arr = [1, rig.title || '', rig.story || '', rig.author || '', rig.fault ? rig.fault[0] : -1, rig.fault ? rig.fault[1] : 0,
      rig.parts.map(function (p) {
        var fl = (p.on ? 1 : 0) | (p.s ? 2 : 0) | (p.b ? 4 : 0) | (p.t === 'limit' && p.max && p.max !== 2 ? p.max * 8 : 0);
        return [TYPES2.indexOf(p.t), p.x, p.y, p.n || '', fl].concat(p.i || []);
      }),
      (rig.modules || []).map(function (m) { var e = [m.id, m.name, m.line || '', m.parts.slice()]; if (m.sub && m.sub.length) e.push(m.sub.slice()); return e; })];
    var bill = billFields(rig), kills = null;
    // The eleventh element: comeback links, a part as its index, a module m as -(m + 1). Absent without kills.
    if (Array.isArray(rig.kills) && rig.kills.length) kills = rig.kills.map(function (k) { return k.m !== undefined && k.m !== null ? -(k.m + 1) : k.p; });
    // The twelfth element: { i: 1 } for an inspection, { l: minutes } for a time limit. Absent without either.
    var insp = null, lim = limitOf(rig);
    var por = portionsOf(rig);
    if (rig.inspect || lim !== null || por !== null) { insp = {}; if (rig.inspect) insp.i = 1; if (lim !== null) insp.l = lim; if (por !== null) insp.p = por; }
    // The thirteenth element: senses, { s: 1 } for rig.senses and f: [[part, sense], ...] for a free list (the twelfth
    // is then {} without an inspection or a limit). Absent in a rig without senses.
    var se = null;
    if (sensesOn(rig)) {
      se = {};
      if (rig.senses) se.s = 1;
      if (Array.isArray(rig.free)) se.f = rig.free.map(function (f) { return [f.p, senseIndex(f.s)]; });
    }
    // The fourteenth element: { q: questions, c: 1 } for ask and compare (the thirteenth is then {} without senses).
    // Absent in a rig without either.
    var ex = null, nq = questionsOf(rig);
    if (nq || rig.compare) { ex = {}; if (nq) ex.q = nq; if (rig.compare) ex.c = 1; }
    // The ninth element: 1 for an extended rig, plus 2 for rig.modes3 (see LOGIC): 0, 1, 2 or 3.
    // The fifteenth element: { u: { part: [support kinds] } } (see SUPPORTS; the fourteenth is then {} without ask or
    // compare). Absent in a rig where no part has supports.
    var sp = null;
    rig.parts.forEach(function (p, pi) { if (nSup(p)) { sp = sp || { u: {} }; sp.u[pi] = p.u.slice(); } });
    if (rig.modes2 || rig.modes3 || bill || kills || insp || se || ex || sp) arr.push((rig.modes2 ? 1 : 0) + (rig.modes3 ? 2 : 0));
    if (bill || kills || insp || se || ex || sp) arr.push(bill || 0);
    if (kills || insp || se || ex || sp) arr.push(kills || []);
    if (insp || se || ex || sp) arr.push(insp || {});
    if (se || ex || sp) arr.push(se || {});
    if (ex || sp) arr.push(ex || {});
    if (sp) arr.push(sp);
    return 'KSG1.' + b64u(JSON.stringify(arr));
  }
  // The bill's fields of a rig, for a share code (the tenth element; absent when the rig sets none, so codes of
  // rigs without them are unchanged): { s: shop, t: time, f: { part: fix }, o: { module: open }, w: { module: swap } }.
  function billFields(rig) {
    var out = {}, any = false, i;
    function put(k, sub, v) { if (!obj(v)) return; if (sub === null) out[k] = v; else { out[k] = out[k] || {}; out[k][sub] = v; } any = true; }
    put('s', null, rig.shop); put('t', null, rig.time);
    for (i = 0; i < rig.parts.length; i++) put('f', i, rig.parts[i].fix);
    var M = rig.modules || [];
    for (i = 0; i < M.length; i++) { put('o', i, M[i].open); put('w', i, M[i].swap); }
    return any ? out : null;
  }
  function decode2(code) {
    try {
      if (typeof code !== 'string' || code.length > 20000) return null;
      var mt = code.match(/KSG1\.([A-Za-z0-9_-]+)/);
      if (!mt) return null;
      var arr = JSON.parse(unb64u(mt[1]));
      if (!Array.isArray(arr) || arr[0] !== 1 || !Array.isArray(arr[6]) || !Array.isArray(arr[7])) return null;
      var parts = [], mods = [], i;
      for (i = 0; i < arr[6].length; i++) {
        var q = arr[6][i];
        if (!Array.isArray(q) || q.length < 5) return null;
        var pd = { t: TYPES2[q[0]], x: q[1], y: q[2], n: q[3], on: q[4] & 1, s: (q[4] & 2) ? 1 : 0, b: (q[4] & 4) ? 1 : 0, i: q.slice(5) };
        if ((q[4] >> 3) & 3) pd.max = (q[4] >> 3) & 3;
        if (q[4] >> 5) return null;
        parts.push(pd);
      }
      for (i = 0; i < arr[7].length; i++) {
        var m = arr[7][i];
        if (!Array.isArray(m) || m.length < 4) return null;
        var md = { id: m[0], name: m[1], line: m[2], parts: m[3] };
        if (m.length > 4) md.sub = m[4];
        mods.push(md);
      }
      var raw = { title: arr[1], story: arr[2], author: arr[3], fault: arr[4] >= 0 ? [arr[4], arr[5]] : null, parts: parts, modules: mods, modes2: arr[8] === 1 || arr[8] === 3 ? 1 : 0 };
      if (arr[8] === 2 || arr[8] === 3) raw.modes3 = 1;
      var spu = obj(arr[14]) && obj(arr[14].u);
      if (spu) for (var sk2 in spu) if (Object.prototype.hasOwnProperty.call(spu, sk2) && /^\d+$/.test(sk2) && parts[+sk2]) parts[+sk2].u = spu[sk2];
      var bf = obj(arr[9]);
      if (bf) {
        // Only own keys that are part or module indices: anything else in an untrusted code is ignored.
        var at = function (tab, list, field) {
          if (!obj(tab)) return;
          for (var key in tab) if (Object.prototype.hasOwnProperty.call(tab, key) && /^\d{1,2}$/.test(key) && list[+key]) list[+key][field] = tab[key];
        };
        raw.shop = bf.s; raw.time = bf.t;
        at(bf.f, parts, 'fix'); at(bf.o, mods, 'open'); at(bf.w, mods, 'swap');
      }
      if (arr[10] !== undefined) {
        if (!Array.isArray(arr[10])) return null;
        raw.kills = arr[10].map(function (x) { return typeof x === 'number' && x < 0 ? { m: -x - 1 } : { p: x }; });
      }
      if (arr[11] !== undefined) {
        var ie = obj(arr[11]);
        if (!ie) return null;
        if (ie.i === 1) raw.inspect = 1;
        if (ie.l !== undefined) raw.limit = { min: ie.l };
        if (ie.p !== undefined) raw.portions = ie.p;
      }
      if (arr[12] !== undefined) {
        var se = obj(arr[12]);
        if (!se) return null;
        if (se.s === 1) raw.senses = 1;
        if (se.f !== undefined) {
          if (!Array.isArray(se.f)) return null;
          raw.free = se.f.map(function (x) { return Array.isArray(x) && x.length === 2 ? { p: x[0], s: x[1] } : null; });
        }
      }
      if (arr[13] !== undefined) {
        var xe = obj(arr[13]);
        if (!xe) return null;
        if (xe.q !== undefined) raw.questions = xe.q;
        if (xe.c === 1) raw.compare = 1;
      }
      return sanitize2(raw);
    } catch (e) { return null; }
  }

  /* ---------- seeded generator ---------- */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var GENS = [
    { cols: [4, 5], rows: [2, 3], np: [6, 11], sw: [1, 2], mods: [1, 1], par: [2, 4], clock: 0.35, both: 0, outs: [2, 2], gate: 0, meterMid: 0, seal: 0, bury: 0,
      mid: { wire: 3, 'switch': 3, fuse: 2, buffer: 2, filter: 1 } },
    { cols: [5, 5], rows: [3, 3], np: [9, 15], sw: [1, 3], mods: [1, 3], par: [3, 6], clock: 0.6, both: 0.4, outs: [2, 3], gate: 0.25, meterMid: 0.08, seal: 0, bury: 0.04,
      mid: { wire: 3, 'switch': 3, fuse: 1, buffer: 2, regulator: 2, filter: 2, divider: 1 } },
    { cols: [6, 6], rows: [3, 4], np: [12, 20], sw: [2, 4], mods: [2, 4], par: [4, 10], clock: 1, both: 1, outs: [2, 3], gate: 0.3, meterMid: 0.1, seal: 0.04, bury: 0.06,
      mid: { wire: 3, 'switch': 3, fuse: 1, buffer: 2, regulator: 2, filter: 2, divider: 2 } },
    // Level 3, only with { nest: true }: modules inside modules (two or three deep), limits and sensors, the extended
    // fault modes.
    { cols: [6, 7], rows: [3, 4], np: [12, 22], sw: [1, 3], mods: [1, 2], par: [4, 10], clock: 0.6, both: 0.5, outs: [2, 3], gate: 0.2, meterMid: 0.08, seal: 0, bury: 0.04,
      mid: { wire: 3, 'switch': 2, fuse: 1, buffer: 2, regulator: 2, filter: 1, divider: 1, limit: 2, sensor: 1 } }
  ];
  var PLACES2 = ['Boiler room', 'Print shop', 'Pump house', 'Signal box', 'Studio', 'Workshop', 'Clock tower', 'Lab bench'];
  var THINGS2 = ['controller', 'rack', 'console', 'drive', 'panel', 'cabinet'];
  var LOADS = ['Motor', 'Heater', 'Lamp', 'Fan'];
  function genModuleName(rig, parts, used) {
    var has = {}, i;
    for (i = 0; i < parts.length; i++) has[rig.parts[parts[i]].t] = 1;
    var base = has.clock || has.divider ? 'Timing board' : has.supply || has.regulator ? 'Power board' : has.and || has.or || has.not ? 'Logic card'
      : has.buffer ? 'Driver card' : has.filter ? 'Filter stage' : has.load || has.meter ? 'Output stage' : 'Relay board';
    var name = base, k = 2;
    while (used[name]) name = base + ' ' + (k++);
    used[name] = 1;
    return name;
  }
  function listNames(rig, mask) {
    var b = bits(mask), out = [];
    for (var i = 0; i < b.length && i < 3; i++) out.push(rig.parts[b[i]].n);
    return out.join(', ') + (b.length > 3 ? ' and more' : '');
  }
  function genModuleLine(rig, info, parts) {
    var cnt = {}, i, words = [];
    for (i = 0; i < parts.length; i++) { var t = rig.parts[parts[i]].t; cnt[t] = (cnt[t] || 0) + 1; }
    for (var t2 in cnt) words.push((cnt[t2] > 1 ? cnt[t2] + ' x ' : '') + PARTS2[t2].name.toLowerCase());
    var s = 'Holds ' + words.join(', ') + '.';
    if (info.feeders) s += ' Fed by ' + listNames(rig, info.feeders) + '.';
    if (info.feeds) s += ' Feeds ' + listNames(rig, info.feeds) + '.';
    return s.slice(0, LIMITS2.mline);
  }
  // The modules a generated comeback may kill for fault (f, m): see addKills in generate2.
  function killTargets(r, f, m) {
    if (m !== SHORT && m !== HIGH) return [];
    var node = m === SHORT ? r.parts[f].i[0] : f, MI = moduleInfo(r), out = [];
    for (var z = 0; z < MI.mods.length; z++) {
      var md = MI.mods[z];
      if ((md.mask >> f) & 1) continue;
      if (((md.feeders >> node) & 1) || (m === SHORT && ((md.mask >> node) & 1))) out.push(z);
    }
    return out;
  }
  function generate2(seed, level, opt) {
    opt = opt || {};
    if (opt.inspect) return generateInspect(seed, level, opt);
    if (opt.senses) return generateSenses(seed, level, opt);
    level =Math.max(0, Math.min(opt.nest ? 3 : 2, level | 0));
    var K = GENS[level], R = rng((seed ^ 0x5A61C0DE) >>> 0), budget = opt.budget || 12000;
    function ri(a, b) { return a + Math.floor(R() * (b - a + 1)); }
    function shuffle(arr) { for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }
    function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
    function num(a, b) { return a - b; }
    function pickMid() {
      var tot = 0, k;
      for (k in K.mid) tot += K.mid[k];
      var r = R() * tot;
      for (k in K.mid) { r -= K.mid[k]; if (r < 0) return k; }
      return 'wire';
    }
    // Level 3: top-level rectangles, each holding a smaller rectangle and sometimes a third one inside that. Returns
    // each module's own parts and children (outer first), or null.
    function nestModules(out, cols, nRows, nOuter) {
      var owner = {}, own = [], sub = [], made = 0, three = false;
      function inRect(list, ax, ay, w, h) { return list.filter(function (q) { return out[q].x >= ax && out[q].x < ax + w && out[q].y >= ay && out[q].y < ay + h; }); }
      function minus(a, b) { return a.filter(function (q) { return b.indexOf(q) < 0; }); }
      for (var tries = 0; tries < 40 && made < nOuter; tries++) {
        var x0 = ri(1, cols - 2), w = ri(2, 3), y0 = ri(0, Math.max(0, nRows - 2)), h = ri(2, Math.max(2, nRows - y0)), all = [], q;
        for (q = 0; q < out.length; q++) if (owner[q] === undefined) all.push(q);
        var mem = inRect(all, x0, y0, w, h);
        if (mem.length < 4 || mem.length > out.length - 3) continue;
        var a = mem[ri(0, mem.length - 1)], inner = inRect(mem, out[a].x, out[a].y, ri(1, 2), ri(1, 3));
        if (inner.length < 2 || inner.length > mem.length - 1) continue;
        var third = null;
        if (inner.length >= 3 && R() < 0.8) {
          var b = inner[ri(0, inner.length - 1)];
          third = inRect(inner, out[b].x, out[b].y, ri(1, 2), ri(1, 2));
          if (third.length < 2 || third.length > inner.length - 1) third = null;
        }
        var oi = own.length;
        own.push(minus(mem, inner)); sub.push([oi + 1]);
        own.push(third ? minus(inner, third) : inner); sub.push(third ? [oi + 2] : []);
        if (third) { own.push(third); sub.push([]); three = true; }
        for (q = 0; q < mem.length; q++) owner[mem[q]] = oi;
        made++;
      }
      return made ? { own: own, sub: sub, three: three } : null;
    }
    var fallback = null, fallbackScore = -1, wantShort = level === 2 && R() < 0.45, want3 = level === 3 && R() < 0.5;
    for (var attempt = 0; attempt < 400; attempt++) {
      var relax = attempt > 150;
      var cols = ri(K.cols[0], K.cols[1]), rows = ri(K.rows[0], K.rows[1]), parts = [], byCol = [], x, i, j, k, ys;
      for (x = 0; x < cols; x++) byCol.push([]);
      var srcT = R() < K.both && rows >= 2 ? ['supply', 'clock'] : [R() < K.clock ? 'clock' : 'supply'];
      ys = shuffle(range(rows)).slice(0, srcT.length).sort(num);
      for (i = 0; i < ys.length; i++) { parts.push({ t: srcT[i], x: 0, y: ys[i], n: '', i: [] }); byCol[0].push(parts.length - 1); }
      for (x = 1; x <= cols - 2; x++) {
        k = level === 0 ? ri(1, Math.min(2, rows)) : ri(2, rows);
        ys = shuffle(range(rows)).slice(0, k).sort(num);
        var prevN = 0;
        for (i = 0; i < byCol[x - 1].length; i++) if (!isOut(parts[byCol[x - 1][i]].t)) prevN++;
        for (i = 0; i < ys.length; i++) {
          var t, r1 = R(), r2 = R(), r3 = R();
          if (x >= 2 && r1 < K.meterMid) t = 'meter';
          else if (r2 < K.gate && prevN >= 2) t = r3 < 0.45 ? 'and' : (r3 < 0.85 ? 'or' : 'not');
          else t = pickMid();
          parts.push({ t: t, x: x, y: ys[i], n: '', i: [] });
          byCol[x].push(parts.length - 1);
        }
      }
      var nL = Math.min(rows, ri(K.outs[0], K.outs[1]));
      ys = shuffle(range(rows)).slice(0, nL).sort(num);
      for (i = 0; i < ys.length; i++) { parts.push({ t: R() < 0.3 ? 'meter' : 'load', x: cols - 1, y: ys[i], n: '', i: [] }); byCol[cols - 1].push(parts.length - 1); }
      var wired = true;
      for (i = 0; i < parts.length && wired; i++) {
        var p = parts[i];
        if (p.t === 'supply' || p.t === 'clock') continue;
        var cand = [];
        for (k = 0; k < byCol[p.x - 1].length; k++) if (!isOut(parts[byCol[p.x - 1][k]].t)) cand.push(byCol[p.x - 1][k]);
        if (!cand.length) { wired = false; break; }
        (function (py) { cand.sort(function (a, b) { return (Math.abs(parts[a].y - py) - Math.abs(parts[b].y - py)) || (a - b); }); })(p.y);
        var first = cand[(cand.length > 1 && R() < 0.3) ? 1 : 0];
        p.i = [first];
        if (INS2[p.t] === 2) {
          var other = -1;
          for (k = 0; k < cand.length; k++) if (cand[k] !== first) { other = cand[k]; break; }
          if (other < 0) p.t = 'wire'; else { p.i.push(other); p.i.sort(function (a, b) { return (parts[a].y - parts[b].y) || (a - b); }); }
        }
      }
      if (!wired) continue;
      var alive = [], changed = true;
      for (i = 0; i < parts.length; i++) alive.push(true);
      while (changed) {
        changed = false;
        var used = {};
        for (i = 0; i < parts.length; i++) if (alive[i]) for (j = 0; j < parts[i].i.length; j++) used[parts[i].i[j]] = 1;
        for (i = 0; i < parts.length; i++) if (alive[i] && !isOut(parts[i].t) && !used[i]) { alive[i] = false; changed = true; }
      }
      var map = {}, out = [], cnt = {};
      for (i = 0; i < parts.length; i++) if (alive[i]) { map[i] = out.length; out.push(parts[i]); }
      for (i = 0; i < out.length; i++) { for (j = 0; j < out[i].i.length; j++) out[i].i[j] = map[out[i].i[j]]; cnt[out[i].t] = (cnt[out[i].t] || 0) + 1; }
      if (out.length < K.np[0] || out.length > K.np[1]) continue;
      if ((cnt['switch'] || 0) < K.sw[0] || (cnt['switch'] || 0) > K.sw[1]) continue;
      if ((cnt.load || 0) + (cnt.meter || 0) < 2) continue;
      var rowUsed = {}, rowMap = {}, nRows = 0, tcount = {}, seals = 0, buried = 0;
      for (i = 0; i < out.length; i++) rowUsed[out[i].y] = 1;
      for (i = 0; i < rows; i++) if (rowUsed[i]) rowMap[i] = nRows++;
      for (i = 0; i < out.length; i++) {
        var q = out[i];
        q.y = rowMap[q.y];
        if (q.t === 'switch') q.on = R() < 0.7 ? 1 : 0;
        if (q.t === 'limit') q.max = 2;
        if (K.seal && q.t === 'wire' && seals < 1 && R() < K.seal) { q.s = 1; seals++; }
        if (K.bury && !q.s && !isOut(q.t) && q.t !== 'supply' && q.t !== 'clock' && buried < 2 && R() < K.bury) { q.b = 1; buried++; }
        tcount[q.t] = (tcount[q.t] || 0) + 1;
        var word = q.t === 'load' ? LOADS[Math.floor(R() * LOADS.length)] : PARTS2[q.t].name;
        q.n = q.t === 'switch' ? 'Switch ' + String.fromCharCode(64 + tcount[q.t]) : word + ' ' + tcount[q.t];
      }
      var rig = { v: 2, title: '', story: '', author: 'Kaput', cols: cols, rows: nRows, parts: out, modules: [], fault: null };
      if (level === 3) rig.modes2 = 1;
      // Modules: rectangles of one or two columns over a few rows, none overlapping.
      var nM = ri(K.mods[0], K.mods[1]), owner = {}, mlist = [], subs = null;
      if (level === 3) {
        var nest = nestModules(out, cols, nRows, nM);
        if (!nest) continue;
        if (want3 && attempt < 150 && !nest.three) continue;      // half the seeds ask for three levels
        mlist = nest.own; subs = nest.sub;
      }
      for (var tries = 0; level < 3 && tries < 30 && mlist.length < nM; tries++) {
        var x0 = ri(1, cols - 1), w = ri(1, 2), y0 = ri(0, nRows - 1), h = ri(1, Math.min(3, nRows)), mem = [];
        for (i = 0; i < out.length; i++) if (out[i].x >= x0 && out[i].x < x0 + w && out[i].y >= y0 && out[i].y < y0 + h && owner[i] === undefined) mem.push(i);
        if (mem.length < 2 || mem.length > out.length - 3) continue;
        for (i = 0; i < mem.length; i++) owner[mem[i]] = mlist.length;
        mlist.push(mem);
      }
      if (mlist.length < K.mods[0]) continue;
      if (structure(rig).length) continue;
      var usedNames = {};
      for (i = 0; i < mlist.length; i++) {
        rig.modules.push({ id: 'M' + (i + 1), name: '', line: '', parts: mlist[i] });
        if (subs && subs[i].length) rig.modules[i].sub = subs[i];
      }
      var MI = moduleInfo(rig);
      for (i = 0; i < mlist.length; i++) {
        var content = subs ? bits(MI.mods[i].mask) : mlist[i];
        rig.modules[i].name = genModuleName(rig, content, usedNames); rig.modules[i].line = genModuleLine(rig, MI.mods[i], content);
      }

      var C = compile(rig), cands = [], b0 = C.cfg0 * C.n, prefer = [];
      for (i = 0; i < C.hyps.length; i++) {
        var sg = C.hyps[i].sig, shows = false;
        for (j = 0; j < C.free.length; j++) if (coarse(sg[b0 + C.free[j]]) !== coarse(C.healthy[b0 + C.free[j]])) shows = true;
        if (!shows) continue;
        cands.push(i);
      }
      shuffle(cands);
      if (level === 2) {
        // Prefer a short whose feeder also feeds a sibling, so the symptom shows somewhere else.
        for (i = 0; i < cands.length; i++) {
          var hy = C.hyps[cands[i]];
          if (hy.m !== SHORT) continue;
          var src = out[hy.p].i[0], sib = 0;
          for (j = 0; j < out.length; j++) if (j !== hy.p && out[j].i.indexOf(src) >= 0) sib++;
          if (sib) prefer.push(cands[i]);
        }
        if (wantShort && attempt < 150) cands = prefer;
        else if (R() < 0.5) cands = prefer.concat(cands.filter(function (c) { return prefer.indexOf(c) < 0; }));
      }
      if (level === 3) {
        // Prefer a fault of the new kinds behind two covers, then either one.
        var both = [];
        for (i = 0; i < cands.length; i++) {
          var hz = C.hyps[cands[i]], mz = C.modOf[hz.p], dz = mz >= 0 && C.mods[mz].depth >= 2, nz = hz.m >= OLD_MODES;
          if (dz && nz) both.push(cands[i]); else if (dz || nz) prefer.push(cands[i]);
        }
        prefer = both.concat(prefer);
        cands = prefer.concat(cands.filter(function (c) { return prefer.indexOf(c) < 0; }));
      }
      if (opt.comebacks) {
        // Faults that can kill a module's replacement first (only with the option: other calls are unchanged).
        var canKill = cands.filter(function (c) { return killTargets(rig, C.hyps[c].p, C.hyps[c].m).length > 0; });
        cands = canKill.concat(cands.filter(function (c) { return canKill.indexOf(c) < 0; }));
      }
      var tried = 0;
      for (i = 0; i < cands.length && tried < 5; i++) {
        var hh = C.hyps[cands[i]];
        if (isOut(out[hh.p].t) && hh.m === 0 && R() < 0.7) continue;
        tried++;
        rig.fault = [hh.p, hh.m];
        var v = check(rig, budget, false);
        if (!v.ok || !v.exact) continue;
        var kinds = {};
        for (j = 0; j < v.line.length; j++) kinds[v.line[j].k] = 1;
        var fscore = (v.par >= K.par[0] && v.par <= K.par[1] ? 4 : 0) + (kinds.open ? 1 : 0) + (kinds.scope ? 1 : 0) + (kinds.flip ? 1 : 0);
        if (fscore > fallbackScore) { fallbackScore = fscore; fallback = JSON.parse(JSON.stringify(rig)); }
        if (v.par < K.par[0] - (relax ? 1 : 0) || v.par > K.par[1]) continue;
        if (level === 2 && !relax && !(kinds.open && kinds.scope && (kinds.flip || attempt >= 60))) continue;
        if (level === 1 && !relax && attempt < 80 && !kinds.open) continue;
        if (level === 3 && !relax) {
          var deep = false;
          for (j = 0; j < v.line.length; j++) if (v.line[j].k === 'open' && C.mods[v.line[j].m].depth >= 2) deep = true;
          if (!deep) continue;
        }
        return finish(addKills(rig));
      }
    }
    if (fallback) return finish(addKills(fallback));
    var spare = { v: 2, title: '', story: '', author: 'Kaput', cols: 4, rows: 2, fault: [2, 0], parts: [
      { t: 'supply', x: 0, y: 0, n: 'Supply 1', i: [] }, { t: 'switch', x: 1, y: 0, n: 'Switch A', i: [0], on: 1 },
      { t: 'wire', x: 2, y: 0, n: 'Wire 1', i: [1] }, { t: 'wire', x: 2, y: 1, n: 'Wire 2', i: [1] },
      { t: 'load', x: 3, y: 0, n: 'Lamp 1', i: [2] }, { t: 'meter', x: 3, y: 1, n: 'Gauge 1', i: [3] }],
      modules: [{ id: 'M1', name: 'Output stage', line: 'Holds the two wires.', parts: [2, 3] }] };
    return finish(spare);
    // With { comebacks: true }: faults that allow it are tried first, and when the fault is a short or a high and a
    // module (not holding the faulty part) is fed by the fault's node, or, for a short, holds the part driving the
    // dragged node, that module's replacement dies: one such module becomes rig.kills, chosen by the seed.
    function addKills(r) {
      if (!opt.comebacks || !r.fault) return r;
      var cands = killTargets(r, r.fault[0], r.fault[1]);
      if (cands.length) r.kills = [{ m: cands[(seed >>> 0) % cands.length] }];
      return r;
    }
    function finish(r) {
      r.title = PLACES2[Math.floor(R() * PLACES2.length)] + ' ' + THINGS2[Math.floor(R() * THINGS2.length)];
      var outs = [];
      for (var z = 0; z < r.parts.length; z++) if (isOut(r.parts[z].t)) outs.push(r.parts[z].n);
      r.story = 'Something is off: check ' + outs.slice(0, 3).join(', ') + '.';
      return r;
    }
  }

  /* generate2(seed, level, { inspect: true }): an inspection rig (see INSPECTIONS) with a time limit. The system comes
     from generate2 with the other options (seed, then seed + 7919 t on later tries), so it is the same kind of rig.
     About a third are healthy (rig.fault null); for the rest, a quiet fault (nothing shows on a free reading at the
     start) is wanted three times in five, and taken when the tries allow it. The rig must validate with an exact par
     of at least 1 (a rig the free readings already settle is passed over);
     its limit is the par-bill strategy's longest line (needMin) plus INSPECT_MARGIN by level, rounded up. Comebacks are
     not combined with it. */
  /* generate2(seed, level, { senses: true }): a sense rig (rig.senses = 1, so every load is heard for free). The system
     comes from generate2 with the other options (seed, then seed + 7919 t on later tries; comeback links dropped, as the
     fault changes). Among the faults that show on a free reading at the start, those that leave a trace on a sense point
     that is not free are tried first (up to four per system, then one other). The first fair one (validates with an exact
     par) whose par is in the level's par range (its low end one lower: senses make tests cheaper) and lower than the same rig's par without senses (or that cannot be
     solved without them) is taken; after SENSE_TRIES systems, the best one found (cheaper with a sense first, then in
     range, then the higher par). Deterministic. With { inspect: true } too, generateInspect
     builds the inspection on such a system. */
  var SENSE_TRIES = 6;
  function generateSenses(seed, level, opt) {
    var base = {}, k;
    for (k in opt) if (Object.prototype.hasOwnProperty.call(opt, k) && k !== 'senses' && k !== 'comebacks') base[k] = opt[k];
    var lv = Math.max(0, Math.min(opt.nest ? 3 : 2, level | 0)), R = rng((seed ^ 0x5E115E5 ^ Math.imul(lv + 1, 0x85EBCA6B)) >>> 0);
    var budget = opt.budget || 12000, fallback = null, fallbackScore = -1, K = GENS[lv], t, i, j;
    function shuffle(arr) { for (var a = arr.length - 1; a > 0; a--) { var b = Math.floor(R() * (a + 1)), x = arr[a]; arr[a] = arr[b]; arr[b] = x; } return arr; }
    for (t = 0; t < SENSE_TRIES; t++) {
      var rig = generate2(t ? ((seed + t * 7919) >>> 0) : seed, lv, base);
      delete rig.kills; rig.senses = 1;
      var C = compile(rig), trace = [], other = [];
      for (i = 0; i < C.hyps.length; i++) {
        if (i === C.none || !showsFree(C, i)) continue;
        var r = C.hyps[i].sen, tr = false;
        for (j = 0; j < r.length && !tr; j++) if (r[j] !== C.senHealthy[j] && C.freeS.indexOf(j % C.nSP) < 0) tr = true;
        (tr ? trace : other).push([C.hyps[i].p, C.hyps[i].m]);
      }
      var list = shuffle(trace).slice(0, 4).concat(shuffle(other).slice(0, 1));
      for (i = 0; i < list.length; i++) {
        rig.fault = list[i];
        var v = check(rig, budget, false);
        if (!v.ok || !v.exact) continue;
        var plain = JSON.parse(JSON.stringify(rig));
        delete plain.senses;
        var w = check(plain, budget, false), cheaper = !w.ok || (w.exact && w.par > v.par), inPar = v.par >= K.par[0] - 1 && v.par <= K.par[1];
        if (cheaper && inPar) return rig;
        var sc = (cheaper ? 2 : 0) + (inPar ? 1 : 0) + Math.min(v.par, K.par[0]) / 100;
        if (sc > fallbackScore) { fallbackScore = sc; fallback = JSON.parse(JSON.stringify(rig)); }
      }
    }
    if (fallback) return fallback;
    var last = generate2(seed, lv, base);
    delete last.kills;
    return last;                                    // no fair sense job in the tries: the plain rig, without senses
  }
  var INSPECT_MARGIN = [0.6, 0.4, 0.25, 0.25];
  function generateInspect(seed, level, opt) {
    var base = {}, k;
    for (k in opt) if (Object.prototype.hasOwnProperty.call(opt, k) && k !== 'inspect' && k !== 'comebacks') base[k] = opt[k];
    var lv = Math.max(0, Math.min(opt.nest ? 3 : 2, level | 0)), R = rng((seed ^ 0x1F11E5ED ^ Math.imul(lv + 1, 0x9E3779B1)) >>> 0), budget = opt.budget || 12000;
    function shuffle(arr) { for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }
    var healthy = R() < 1 / 3, quiet = R() < 0.75;
    for (var t = 0; t < 40; t++) {
      var rig = generate2(t ? ((seed + t * 7919) >>> 0) : seed, lv, base), cands = [], i, j;
      rig.inspect = 1; rig.fault = null; delete rig.kills;
      if (healthy) cands.push(null);
      else {
        var C = compile(rig), b0 = C.cfg0 * C.n, q = [], l = [];
        for (i = 0; i < C.hyps.length; i++) {
          if (i === C.none) continue;
          var sg = C.hyps[i].sig, shows = false;
          for (j = 0; j < C.free.length; j++) if (coarse(sg[b0 + C.free[j]]) !== coarse(C.healthy[b0 + C.free[j]])) shows = true;
          (shows ? l : q).push([C.hyps[i].p, C.hyps[i].m]);
        }
        shuffle(q); shuffle(l);
        // Every quiet fault opens on the same hypotheses (the quiet ones and no-fault), so one try tells for all.
        cands = quiet ? (t < 25 ? q.slice(0, 1) : q.slice(0, 1).concat(l.slice(0, 4))) : l.slice(0, 5).concat(q.slice(0, 1));
      }
      for (i = 0; i < cands.length; i++) {
        rig.fault = cands[i];
        var v = check(rig, budget, true);
        // A par of 0 is no inspection: the free readings already settle it, and the limit leaves no time for a test.
        if (!v.ok || !v.exact || v.par < 1 || !v.parBill || !inRange(v.needMin, 0, LIMIT_MAX)) continue;
        var lim = Math.ceil(v.needMin * (1 + INSPECT_MARGIN[lv]));
        rig.limit = { min: Math.max(1, Math.min(LIMIT_MAX, lim)) };
        var outs = [];
        for (j = 0; j < rig.parts.length; j++) if (isOut(rig.parts[j].t)) outs.push(rig.parts[j].n);
        rig.story = 'Inspection: check ' + outs.slice(0, 3).join(', ') + ' before it goes back into service. Find what is about to fail, or sign it off.';
        return rig;
      }
    }
    // The spare: a small healthy system, always fair.
    var spare = { v: 2, title: 'Workshop panel', story: 'Inspection: check Lamp 1, Gauge 1 before it goes back into service. Find what is about to fail, or sign it off.',
      author: 'Kaput', cols: 4, rows: 2, fault: null, inspect: 1, parts: [
      { t: 'supply', x: 0, y: 0, n: 'Supply 1', i: [] }, { t: 'switch', x: 1, y: 0, n: 'Switch A', i: [0], on: 1 },
      { t: 'wire', x: 2, y: 0, n: 'Wire 1', i: [1] }, { t: 'wire', x: 2, y: 1, n: 'Wire 2', i: [1] },
      { t: 'load', x: 3, y: 0, n: 'Lamp 1', i: [2] }, { t: 'meter', x: 3, y: 1, n: 'Gauge 1', i: [3] }], modules: [] };
    var vs = check(spare, budget, true);
    spare.limit = { min: Math.max(1, Math.ceil((vs.needMin || 30) * (1 + INSPECT_MARGIN[lv]))) };
    return spare;
  }

  var api = { LEVELS: LEVELS, SHAPES: SHAPES, CODES: CODES, SIG: SIG, lvl: lvl, shp: shp, sigName: sigName, coarse: coarse, coarseName: coarseName,
    SUPPORT_KINDS: SUPPORT_KINDS, MAX_SUPPORTS: MAX_SUPPORTS, nSup: nSup, mainIns: mainIns, gate: gate, HKEY: HKEY, TYPE_LINES_WIDE: TYPE_LINES_WIDE, INSMAX: INSMAX, xferN: xferN, needsN: needsN, logic: logic, LOGIC_TYPES: LOGIC_TYPES, LOGIC_MODES: LOGIC_MODES, LOGIC_WORDS: LOGIC_WORDS,
    TYPES2: TYPES2, PARTS2: PARTS2, INS2: INS2, MODES: MODES, MODE_TYPES: MODE_TYPES, MODE_LINES: MODE_LINES, LIMITS2: LIMITS2,
    WRONG_COST: WRONG_COST, MAX_WRONG: MAX_WRONG, SWAP_PENALTY: SWAP_PENALTY, METER_COST: METER_COST, SCOPE_COST: SCOPE_COST, BURY_EXTRA: BURY_EXTRA,
    OLD_TYPES: OLD_TYPES, OLD_MODES: OLD_MODES, SWAP_COSTS: SWAP_COSTS, MAX_DEPTH: MAX_DEPTH, extended: extended,
    swapCost: function (rigOrC, m) { var C = asC(rigOrC); return isInt(m, 0, C.nM) ? swapCost(C, m) : 0; }, canOpen: canOpen, canSwap: canSwap,
    xfer: xfer, hurt: hurt, drag: drag, modeOk: modeOk, modesFor: modesFor, worse: worse,
    moduleInfo: moduleInfo, ports: ports, compile: compile, listActions: listActions, actCost: actCost, solve: solve,
    newGame: newGame, act: act, doTest: doTest, doFix: doFix, doSwap: doSwap, doHint: doHint, suggest: suggest, replay: replay,
    score: score, stars: stars, readings: readings, hypsLeft: hypsLeft, sure: sure, culprit: culprit, canProbe: canProbe, canFix: canFix,
    suspectParts: suspectParts, expected: expected, manual: manual, structure: structure, validate: validate,
    sanitize2: sanitize2, encode2: encode2, decode2: decode2, rng: rng, generate2: generate2, bits: bits, pop: pop,
    SKIN_WORDS: SKIN_WORDS, ELECTRICAL_SKINS: ELECTRICAL_SKINS, skinWords: skinWords, sayLevel: sayLevel, sayCode: sayCode, sayCoarse: sayCoarse, typeName: typeName, typeLine: typeLine,
    modeName: modeName, modeLine: modeLine, modePast: modePast,
    SHOP_DEFAULT: SHOP_DEFAULT, TIME_DEFAULTS: TIME_DEFAULTS, FIX_DEFAULTS: FIX_DEFAULTS, OPEN_DEFAULT: OPEN_DEFAULT, SWAP_DEFAULT: SWAP_DEFAULT,
    BILL_LIMITS: BILL_LIMITS, billTotal: billTotal, billCost: function (rigOrC, a) { return billCost(asC(rigOrC), a); },
    billTables: function (rigOrC) { return asC(rigOrC).bill; }, billPar: billPar, swapBill: function (rigOrC, budget) { return swapBillOf(asC(rigOrC), budget); },
    billOf: billOf,
    MAX_KILLS: MAX_KILLS, COMEBACK_COST: COMEBACK_COST, reopen: reopen,
    MISS_COST: MISS_COST, LIMIT_MAX: LIMIT_MAX, INSPECT_MARGIN: INSPECT_MARGIN, doSignoff: doSignoff, canAfford: canAfford, timeLeft: timeLeft, portionsLeft: portionsLeft, PORTIONS_MAX: PORTIONS_MAX,
    healthy: healthyRig, limitOf: limitOf, signoffWord: signoffWord, verdictWord: verdictWord, verdictLine: verdictLine,
    stressed: function (rig, f, m) { return bits(stressed(rig, f, modeIndex(m))); },
    SENSES: SENSES, SENSE_READS: SENSE_READS, SENSE_TABLE: SENSE_TABLE, SENSE_TIME: SENSE_TIME, MODULE_SENSES: MODULE_SENSES,
    SENSE_TRIES: SENSE_TRIES, senseOk: senseOk, senseRead: senseRead, senseIndex: senseIndex, sensesOn: sensesOn, canSense: canSense,
    senseName: senseName, senseWord: senseWord,
    QUESTIONS_MAX: QUESTIONS_MAX, ASK_TIME: ASK_TIME, COMPARE_TIME: COMPARE_TIME, COMPARE_COST: COMPARE_COST, TYPE_LINES: TYPE_LINES,
    questionsOf: questionsOf, askCost: askCost, canAsk: canAsk, canCompare: canCompare, doAsk: doAsk, doCompare: doCompare,
    askWord: askWord, askLine: askLine, compareWord: compareWord, compareLine: compareLine };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KaputSignal = api;
})(this);
