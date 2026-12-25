/* Kaput sheet: a scenario as a file a person can write. Pure logic, no DOM. Runs in the browser (window.KaputSheet,
   loaded after src/levels.js) and in Node (module.exports). Nothing here changes a rule: a sheet becomes an ordinary
   rig (src/signal.js) or tree (src/levels.js), and it is their sanitize and validate that judge it.

   WHY. The owner (2026-12-03): Make was hard to use; let people write whatever they want offline, by hand or with any
   AI, and read the file. So the format is words, not coordinates: the board is laid out here.

   THE SHEET (plain text; '#' starts a comment; names are at most 16 characters and unique in the file):
     KAPUT SCENARIO
     title: Garage fridge runs warm
     shop: Appliance repair            which shop's look and words (SHOPS below); optional
     story: what the customer says     true to what can be seen at the start; optional but wanted
     scene: where we are               optional
     system: how the healthy system works, in a few sentences     optional (the manual)
     how it works: Heading | text shown after the job is solved   optional
     ask: A question? | The customer's answer.                    optional, repeatable
     inspection: yes                   nothing may be wrong: the player proves it or signs it off
     rules: extended, inputs           advanced: more kinds of fault in play (modes2, modes3)

     parts:                            the board (the top board of a deep system)
       Panel      = power source
       Breaker 3  = breaker, fed by Panel
       Wall switch = switch (off), fed by Breaker 3          -- a note for the manual
       Relay      = needs both, fed by Fuse and Wall switch
       Drive      = driver, fed by Run signal; needs power from Panel, an enable from Door contact
       Furnace    = unit, fed by Line power, Heat wire        a unit has its own board below
       Lamp       = light, fed by Breaker 3
     box Burner cover: Igniter, Gas valve                     a closed cover over some parts of this board

     board Furnace:                    the board inside the unit of that name
       in: Line in, Call in            one name per feed of the unit, in the same order
       parts ... as above ...
       out: Warm air, Board light      what leaves the unit; the board above uses these names as feeds

     fault: Breaker 3, tripped         the part, and how it failed, in plain words (FAULTS below)

   KINDS (the word after '='): any phrase in KINDS below, for example power source, wire, pipe, step, switch, valve,
   fuse, breaker, regulator, driver, pump, filter, needs both, either, takes over, cutoff, sensor, light, motor,
   gauge, unit, changeover, two of three, compares. Options go in brackets: (on), (off), (low), (normal), (high),
   (sealed), (hard to reach).

   JSON. The same thing as data: { kaput: 1, title, shop, story, scene, system, how: { h, b }, ask: [{ q, a }],
   inspection, rules: [..], boards: [{ name, ins: [..], outs: [..], parts: [{ name, kind, from: [..], needs:
   [{ k, from }], opts: [..], note }], boxes: [{ name, parts: [..] }] }], fault: { part, how } }. boards[0] is the
   top board. read() takes either: text that starts with '{' is JSON.

   API.
     parse(text)            { ok, errors: [{ line, msg }], doc }        the sheet as a doc (no judgment yet)
     build(doc)             { ok, errors, kind: 'rig' | 'tree', rig, tree, skin, meta: { scene, how, ask } }
     read(text)             parse, build, sanitize and validate: adds v (the engine's validate result)
     write(rigOrTree, meta) the sheet text of a rig or a tree (what it cannot say is listed in .lost)
     toJSON(doc), SPEC, TEMPLATE, PROMPT   the JSON form, and the texts the Make screen offers
   LAYOUT. A part sits one column right of its rightmost feed, in the free row nearest its feeds; a full column pushes
   it right. Eight columns, six rows (the engine's bench). */
(function (root) {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports;
  var S = node ? require('./signal.js') : root.KaputSignal;
  var L = node ? require('./levels.js') : root.KaputLevels;
  var COLS = S.LIMITS2.cols, ROWS = S.LIMITS2.rows, LABEL = S.LIMITS2.label, MAX_TEXT = 60000;
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function low(s) { return String(s).toLowerCase().replace(/\s+/g, ' ').trim(); }

  // The words for each engine type. The first is the one write() uses. Longest phrase wins when reading.
  var KINDS = {
    supply: ['power source', 'source', 'supply', 'battery', 'panel', 'mains', 'tank', 'water main', 'gas supply', 'feed in', 'starts here'],
    clock: ['timer source', 'pulse source', 'clock'],
    wire: ['wire', 'cable', 'lead', 'cord', 'pipe', 'line', 'hose', 'duct', 'link', 'step', 'handoff', 'connector', 'outlet', 'passes it on', 'part'],
    'switch': ['switch', 'valve', 'tap', 'button', 'key', 'control', 'toggle', 'lever'],
    fuse: ['fuse', 'breaker', 'safety', 'safety switch', 'cutout', 'check'],
    regulator: ['regulator', 'transformer', 'thermostat', 'dimmer', 'governor', 'holds it steady'],
    buffer: ['driver', 'booster', 'relay', 'pump', 'amplifier', 'chip', 'board', 'restores it'],
    filter: ['filter', 'smoother', 'capacitor'],
    divider: ['divider', 'slows it down'],
    and: ['needs both', 'needs all', 'needs every', 'interlock', 'both'],
    or: ['either', 'takes either', 'backup join', 'any'],
    not: ['takes over', 'standby', 'inverter', 'on when off'],
    limit: ['cutoff', 'limit', 'relief valve', 'overload', 'trips above'],
    sensor: ['sensor', 'sender', 'probe', 'reports level'],
    load: ['light', 'lamp', 'motor', 'fan', 'heater', 'output', 'load', 'fixture', 'result', 'what it runs', 'dish', 'sign', 'device'],
    meter: ['gauge', 'meter', 'display', 'indicator', 'readout', 'status light'],
    nand: ['unless both', 'alarm unless all'],
    nor: ['only if neither'],
    xor: ['one or the other', 'two-way'],
    sel: ['changeover', 'selector', 'picks one'],
    vote: ['two of three', 'voter'],
    cmp: ['compares', 'compare'],
    unit: ['unit', 'box with a board', 'assembly', 'module']
  };
  // How a part failed, in words, for each engine fault mode. The first is the one write() uses.
  var FAULTS = {
    dead: ['broken', 'dead', 'open', 'blocked', 'failed', 'burnt out', 'blown', 'tripped', 'gives nothing', 'missing', 'stuck shut'],
    stuck: ['stuck on', 'stuck open', 'welded', 'always on', 'jammed on'],
    weak: ['weak', 'low', 'restricted', 'clogged', 'worn', 'partly closed', 'falling short'],
    noisy: ['noisy', 'rippling', 'surging', 'unsteady', 'lumpy'],
    gappy: ['bad connection', 'intermittent', 'loose', 'dropping out', 'cuts in and out'],
    rounded: ['soft edges', 'sluggish'],
    slow: ['slow', 'running slow'],
    'short': ['shorted', 'leaking', 'drags its feed down'],
    high: ['running high', 'too high', 'overshooting', 'too much'],
    trips: ['trips early', 'trips too soon'],
    drift: ['reads low', 'drifted', 'out of calibration'],
    bridge: ['bridged inputs', 'inputs touching']
  };
  // shop name or id -> the skin that draws it. A sheet that names no shop is drawn as a circuit.
  var SHOPS = { auto: 'car', automotive: 'car', car: 'car', plumbing: 'plumbing', 'home plumbing': 'plumbing', electrical: 'electric', 'home electrical': 'electric',
    cooking: 'kitchen', kitchen: 'kitchen', baking: 'kitchen', 'baking and pastry': 'kitchen', hvac: 'hvac', 'heating and cooling': 'hvac', appliance: 'electric',
    'appliance repair': 'electric', computers: 'network', 'computers and networks': 'network', network: 'network', clinical: 'clinic', 'clinical diagnosis': 'clinic',
    clinic: 'clinic', money: 'process', 'money and paperwork': 'process', office: 'process', garden: 'garden', gardening: 'garden', 'gardening and plants': 'garden',
    engines: 'car', 'small engines': 'car', bikes: 'bike', bicycles: 'bike', motorcycles: 'car', electronics: 'phone', 'phones and electronics': 'phone', phone: 'phone',
    logic: 'electric', 'logic and controls': 'electric', aviation: 'aircraft', 'field calls': 'electric', field: 'electric', electric: 'electric', grammar: 'process', 'grammar and editing': 'process' };
  // The game's shops, in Work's order (src/ext/shell.js): the names the format offers. Every one is in SHOPS.
  var SHOP_NAMES = ['Automotive', 'Home plumbing', 'Home electrical', 'Cooking', 'Heating and cooling', 'Appliance repair', 'Baking and pastry', 'Computers and networks',
    'Clinical diagnosis', 'Money and paperwork', 'Grammar and editing', 'Gardening and plants', 'Small engines', 'Bicycles', 'Motorcycles', 'Phones and electronics',
    'Logic and controls', 'Aviation', 'Field calls'];
  var SKIN_SHOP = { car: 'Automotive', plumbing: 'Home plumbing', electric: 'Home electrical', kitchen: 'Cooking', hvac: 'Heating and cooling', network: 'Computers and networks',
    clinic: 'Clinical diagnosis', process: 'Money and paperwork', garden: 'Gardening and plants', bike: 'Bicycles', phone: 'Phones and electronics', aircraft: 'Aviation' };
  var SUP_WORDS = [['power', 0], ['an enable', 1], ['enable', 1], ['a go-ahead', 1], ['a clock', 2], ['clock', 2]];
  var OPTS = { on: 1, off: 1, low: 1, normal: 1, high: 1, sealed: 1, 'hard to reach': 1 };
  var KIND_LIST = (function () { var out = []; for (var t in KINDS) for (var i = 0; i < KINDS[t].length; i++) out.push([KINDS[t][i], t]); out.sort(function (a, b) { return b[0].length - a[0].length; }); return out; })();
  function kindOf(word) {
    var w = low(word);
    if (own(KINDS, w) && w !== 'unit') return w;                 // an engine type by its own name
    for (var i = 0; i < KIND_LIST.length; i++) if (KIND_LIST[i][0] === w) return KIND_LIST[i][1];
    return '';
  }
  function kindWords() { var out = []; for (var t in KINDS) out.push(KINDS[t][0]); return out.join(', '); }

  /* ---------- parse: text -> doc ---------- */
  function parse(text) {
    var errors = [], doc = { kaput: 1, title: '', shop: '', story: '', scene: '', system: '', how: null, ask: [], inspection: false, rules: [], boards: [], fault: null };
    function err(line, msg) { if (errors.length < 30) errors.push({ line: line, msg: msg }); }
    if (typeof text !== 'string' || !text.trim()) { err(0, 'There is nothing to read. Paste a scenario, or open a file.'); return { ok: false, errors: errors, doc: doc }; }
    if (text.length > MAX_TEXT) { err(0, 'That is too long to be a scenario (' + text.length + ' characters; the most is ' + MAX_TEXT + ').'); return { ok: false, errors: errors, doc: doc }; }
    text = unwrap(text);
    if (/^\s*\{/.test(text)) return fromJSON(text);
    var lines = text.replace(/\r\n?/g, '\n').split('\n'), cur = null, seenHead = false, n;
    function board(name, at) { var b = { name: name, ins: [], outs: [], parts: [], boxes: [], line: at }; doc.boards.push(b); return b; }
    for (n = 0; n < lines.length; n++) {
      // Only a line that starts with # is a comment (as the format says): a # inside a name or a story is kept.
      var raw = lines[n].replace(/^\s*#.*$/, ''), s = raw.trim(), at = n + 1, m;
      if (!s) continue;
      if (/^kaput scenario\b/i.test(s)) { seenHead = true; continue; }
      if ((m = /^board\s+(.+?):\s*$/i.exec(s))) { cur = board(m[1].trim(), at); continue; }
      if (/^parts:\s*$/i.test(s)) { if (doc.boards.length) err(at, 'There is already a board before this "parts:" line. Start every board after the first with "board Name:".'); cur = board('', at); continue; }
      // A box line has no "=" before its colon: "Box fan = motor ... -- a note: more" is a part called Box fan.
      if ((m = /^box\s+([^=]+?):\s*(.*)$/i.exec(s))) {
        if (!cur) { err(at, 'A box belongs to a board. Put it after the parts it covers.'); continue; }
        cur.boxes.push({ name: m[1].trim(), parts: m[2].split(',').map(function (x) { return x.trim(); }).filter(Boolean), line: at }); continue;
      }
      if ((m = /^(in|out):\s*(.*)$/i.exec(s)) && cur) {
        var list = m[2].split(',').map(function (x) { return x.trim(); }).filter(Boolean);
        if (m[1].toLowerCase() === 'in') cur.ins = cur.ins.concat(list); else cur.outs = cur.outs.concat(list);
        continue;
      }
      if ((m = /^fault:\s*(.*)$/i.exec(s))) {
        var fc = m[1].indexOf(',');
        if (fc < 0) err(at, 'Write the fault as: fault: Part name, how it failed. For example: fault: Breaker 3, tripped.');
        else doc.fault = { part: m[1].slice(0, fc).trim(), how: m[1].slice(fc + 1).trim(), line: at };
        continue;
      }
      var eq = s.indexOf('=');
      if (cur && eq > 0 && !/^[a-z ]+:\s/i.test(s.slice(0, eq + 1))) { partLine(cur, s, eq, at); continue; }
      if ((m = /^([a-z][a-z ]*):\s*(.*)$/i.exec(s))) {
        var key = low(m[1]), val = m[2].trim();
        if (key === 'title') doc.title = val;
        else if (key === 'shop') doc.shop = val;
        else if (key === 'story') doc.story = doc.story ? doc.story + ' ' + val : val;
        else if (key === 'scene') doc.scene = doc.scene ? doc.scene + ' ' + val : val;
        else if (key === 'system' || key === 'how the system works') doc.system = doc.system ? doc.system + ' ' + val : val;
        else if (key === 'how it works' || key === 'how') { var bar = val.indexOf('|'); doc.how = bar < 0 ? { h: 'How it works', b: val } : { h: val.slice(0, bar).trim(), b: val.slice(bar + 1).trim() }; }
        else if (key === 'ask') { var b2 = val.indexOf('|'); if (b2 < 0) err(at, 'Write a question as: ask: The question? | The answer.'); else doc.ask.push({ q: val.slice(0, b2).trim(), a: val.slice(b2 + 1).trim() }); }
        else if (key === 'inspection') doc.inspection = /^(yes|true|1)$/i.test(val);
        else if (key === 'rules') doc.rules = val.split(',').map(low).filter(Boolean);
        else err(at, 'I do not know the line "' + m[1] + ':". The lines are title, shop, story, scene, system, how it works, ask, inspection, parts, board, box, in, out and fault.');
        continue;
      }
      err(at, 'I cannot read this line: "' + s.slice(0, 60) + '". A part is written as: Name = kind, fed by Other part.');
    }
    function partLine(b, s2, eq2, at2) {
      var name = s2.slice(0, eq2).trim(), rest = s2.slice(eq2 + 1), note = '', dd = rest.indexOf(' -- ');
      if (dd >= 0) { note = rest.slice(dd + 4).trim(); rest = rest.slice(0, dd); }
      var needs = [], semi = rest.search(/;\s*needs\b/i);
      if (semi >= 0) {
        rest.slice(semi).replace(/^;\s*needs\s*/i, '').split(',').forEach(function (chunk) {
          var c = chunk.trim(), k = -1, from = '';
          for (var i = 0; i < SUP_WORDS.length && k < 0; i++) { var re = new RegExp('^' + SUP_WORDS[i][0] + '\\s+from\\s+(.+)$', 'i'), mm = re.exec(c); if (mm) { k = SUP_WORDS[i][1]; from = mm[1].trim(); } }
          if (k < 0) err(at2, 'Write what a part needs as: needs power from X, an enable from Y, a clock from Z. I could not read "' + c + '".');
          else needs.push({ k: S.SUPPORT_KINDS[k], from: from });
        });
        rest = rest.slice(0, semi);
      }
      var fed = '', fi = rest.search(/,\s*fed by\b/i);
      if (fi >= 0) { fed = rest.slice(fi).replace(/^,\s*fed by\s*/i, '').trim(); rest = rest.slice(0, fi); }
      var opts = [], kind = rest.replace(/\(([^)]*)\)/g, function (all, o) { o.split(',').forEach(function (x) { if (x.trim()) opts.push(low(x)); }); return ' '; }).trim();
      b.parts.push({ name: name, kind: kind, fed: fed, from: [], needs: needs, opts: opts, note: note, line: at2 });
    }
    if (!doc.boards.length) err(0, 'There are no parts. After the story, write "parts:" and then one line for each part.');
    resolveFeeds(doc, err);
    void seenHead;
    return { ok: !errors.length, errors: errors, doc: doc };
  }
  /* What a chat assistant gives back: the scenario in a code block, often with a sentence before or after it. Keep
     only the scenario: the first fenced block that holds one, else the text from its "KAPUT SCENARIO" line on. Lines
     before that line become blank, so the line numbers in error messages still match what the player pasted. */
  function unwrap(text) {
    var t = text.replace(/\r\n?/g, '\n'), re = /^[ \t]*```[^\n]*\n([\s\S]*?)^[ \t]*```[ \t]*$/gm, m, L, h;
    while ((m = re.exec(t))) {
      if (/^\s*(kaput scenario\b|\{)/i.test(m[1]) || /^[ \t]*kaput scenario\b/im.test(m[1])) {
        var pre = t.slice(0, m.index).split('\n').length;     // the block's first line, counted from 1
        t = new Array(pre + 1).join('\n') + m[1];
        break;
      }
    }
    L = t.split('\n');
    for (h = 0; h < L.length && !/^\s*kaput scenario\b/i.test(L[h]); h++) { /* the header line */ }
    if (h < L.length && h > 0 && !/^\s*\{/.test(t)) for (var i = 0; i < h; i++) L[i] = '';
    return L.map(function (ln) { return /^[ \t]*```/.test(ln) ? '' : ln; }).join('\n');   // a stray fence line is blank
  }
  // "fed by A and B" is split once every name in the file is known, so a name may hold "and".
  function resolveFeeds(doc, err) {
    var names = {};
    doc.boards.forEach(function (b) {
      b.parts.forEach(function (p) { names[low(p.name)] = 1; });
      b.ins.forEach(function (x) { names[low(x)] = 1; });
    });
    doc.boards.forEach(function (b) {
      b.parts.forEach(function (p) {
        if (p.from.length || !p.fed) return;
        p.fed.split(',').forEach(function (chunk) {
          var c = chunk.trim();
          if (!c) return;
          if (names[low(c)]) { p.from.push(c); return; }
          var bits = c.split(/\s+and\s+/i).map(function (x) { return x.trim(); }).filter(Boolean);
          if (bits.length > 1 && bits.every(function (x) { return names[low(x)]; })) { p.from = p.from.concat(bits); return; }
          p.from.push(c);                         // unknown: build() says so, with the line
        });
      });
    });
  }
  function fromJSON(text) {
    var errors = [], d = null;
    try { d = JSON.parse(text); } catch (e) { errors.push({ line: 0, msg: 'That looks like JSON, but it does not parse: ' + String(e.message).slice(0, 120) }); }
    var doc = { kaput: 1, title: '', shop: '', story: '', scene: '', system: '', how: null, ask: [], inspection: false, rules: [], boards: [], fault: null };
    function str(x, n) { return typeof x === 'string' ? x.slice(0, n) : ''; }
    function arr(x) { return Array.isArray(x) ? x : []; }
    if (d && typeof d === 'object' && !Array.isArray(d)) {
      doc.title = str(d.title, 200); doc.shop = str(d.shop, 60); doc.story = str(d.story, 2000); doc.scene = str(d.scene, 2000); doc.system = str(d.system, 3000);
      if (d.how && typeof d.how === 'object') doc.how = { h: str(d.how.h, 200), b: str(d.how.b, 3000) };
      doc.ask = arr(d.ask).slice(0, 12).map(function (x) { return { q: str(x && x.q, 300), a: str(x && x.a, 300) }; });
      doc.inspection = !!d.inspection; doc.rules = arr(d.rules).map(function (x) { return low(str(x, 20)); });
      doc.boards = arr(d.boards).slice(0, 20).map(function (b) {
        b = b && typeof b === 'object' ? b : {};
        return { name: str(b.name, 60), line: 0, ins: arr(b.ins).map(function (x) { return str(x, 60); }), outs: arr(b.outs).map(function (x) { return str(x, 60); }),
          parts: arr(b.parts).slice(0, 40).map(function (p) {
            p = p && typeof p === 'object' ? p : {};
            return { name: str(p.name, 60), kind: str(p.kind, 60), fed: '', line: 0, note: str(p.note, 300), from: arr(p.from).map(function (x) { return str(x, 60); }),
              needs: arr(p.needs).map(function (x) { return { k: low(str(x && x.k, 20)), from: str(x && x.from, 60) }; }), opts: arr(p.opts).map(function (x) { return low(str(x, 20)); }) };
          }),
          boxes: arr(b.boxes).slice(0, 8).map(function (x) { return { name: str(x && x.name, 60), line: 0, parts: arr(x && x.parts).map(function (y) { return str(y, 60); }) }; }) };
      });
      if (d.fault && typeof d.fault === 'object') doc.fault = { part: str(d.fault.part, 60), how: str(d.fault.how, 80), line: 0 };
      if (!doc.boards.length) errors.push({ line: 0, msg: 'The JSON has no boards. It needs "boards": [{ "parts": [...] }].' });
    } else if (!errors.length) errors.push({ line: 0, msg: 'The JSON must be one object: { "kaput": 1, "title": ..., "boards": [...] }.' });
    return { ok: !errors.length, errors: errors, doc: doc };
  }
  function toJSON(doc) {
    var d = { kaput: 1, title: doc.title, shop: doc.shop, story: doc.story };
    if (doc.scene) d.scene = doc.scene;
    if (doc.system) d.system = doc.system;
    if (doc.how) d.how = doc.how;
    if (doc.ask.length) d.ask = doc.ask;
    if (doc.inspection) d.inspection = true;
    if (doc.rules.length) d.rules = doc.rules;
    d.boards = doc.boards.map(function (b) {
      var o = { name: b.name };
      if (b.ins.length) o.ins = b.ins;
      o.parts = b.parts.map(function (p) { var q = { name: p.name, kind: p.kind }; if (p.from.length) q.from = p.from; if (p.needs.length) q.needs = p.needs; if (p.opts.length) q.opts = p.opts; if (p.note) q.note = p.note; return q; });
      if (b.boxes.length) o.boxes = b.boxes.map(function (x) { return { name: x.name, parts: x.parts }; });
      if (b.outs.length) o.outs = b.outs;
      return o;
    });
    if (doc.fault) d.fault = { part: doc.fault.part, how: doc.fault.how };
    return JSON.stringify(d, null, 2);
  }

  /* ---------- build: doc -> rig or tree ---------- */
  function build(doc) {
    var errors = [];
    function err(line, msg) { if (errors.length < 30) errors.push({ line: line || 0, msg: msg }); }
    var B = doc.boards, nB = B.length, byName = {}, boardOf = {}, i, b;
    if (!nB) { err(0, 'There are no parts.'); return { ok: false, errors: errors }; }
    if (nB > L.MAX_BOARDS) err(0, 'Too many boards (' + nB + '). The most is ' + L.MAX_BOARDS + '.');
    // Said here, so nothing is cut short later without a word.
    if (doc.title && doc.title.length > S.LIMITS2.title) err(0, 'The title is ' + doc.title.length + ' characters long. The most is ' + S.LIMITS2.title + '.');
    // A story over the limit keeps its first whole sentences; the rest opens the scene (AI-written stories run long).
    if (doc.story && doc.story.length > S.LIMITS2.story) {
      var cut = -1, re = /[.!?]["')]?(\s|$)/g, mm;
      while ((mm = re.exec(doc.story)) && mm.index + mm[0].trimEnd().length <= S.LIMITS2.story) cut = mm.index + mm[0].trimEnd().length;
      if (cut >= 40) {
        var rest = doc.story.slice(cut).trim(), was = doc.story.length;
        doc.story = doc.story.slice(0, cut); doc.scene = rest + (doc.scene ? ' ' + doc.scene : '');
        // Said, never silent (smoke-qa-fixes): the Check step shows doc.notes.
        doc.notes = (doc.notes || []).concat(['The story was ' + was + ' characters, over ' + S.LIMITS2.story + '. Its last sentences now open the scene: ' + rest.slice(0, 120) + (rest.length > 120 ? '…' : '')]);
      }
    }
    if (doc.story && doc.story.length > S.LIMITS2.story) err(0, 'The story is ' + doc.story.length + ' characters long. The most is ' + S.LIMITS2.story + ': put the rest in the scene.');
    for (b = 0; b < nB; b++) {
      var nParts = B[b].ins.length + B[b].parts.length, nSw = B[b].parts.filter(function (p) { return kindOf(p.kind) === 'switch'; }).length;
      if (nParts > S.LIMITS2.parts) err(B[b].line, (B[b].name ? 'The board ' + B[b].name : 'The board') + ' has ' + nParts + ' parts. The most is ' + S.LIMITS2.parts + ': make a unit of some of them.');
      if (nSw > S.LIMITS2.switches) err(B[b].line, (B[b].name ? 'The board ' + B[b].name : 'The board') + ' has ' + nSw + ' switches. The most is ' + S.LIMITS2.switches + '.');
    }
    // Names: unique in the file, short enough for a tile.
    for (b = 0; b < nB; b++) {
      if (b > 0) { if (!B[b].name) err(B[b].line, 'Every board after the first needs a name: "board Name:".'); else if (own(boardOf, low(B[b].name))) err(B[b].line, 'Two boards are called "' + B[b].name + '".'); else boardOf[low(B[b].name)] = b; }
      B[b].ins.forEach(function (x) { nameIt(x, b, B[b].line, 'in'); });
      B[b].parts.forEach(function (p) { nameIt(p.name, b, p.line, p); });
    }
    function nameIt(name, bb, line, what) {
      var k = low(name);
      if (!name) { err(line, 'A part has no name.'); return; }
      if (name.length > LABEL) err(line, 'The name "' + name + '" is too long: ' + name.length + ' characters, and a tile holds ' + LABEL + '.');
      if (/[=,;|]/.test(name)) err(line, 'The name "' + name + '" may not hold = , ; or |.');
      if (own(byName, k)) err(line, 'Two parts are called "' + name + '". Every name in a scenario must be different.');
      else byName[k] = { b: bb, what: what };
    }
    // Types.
    var unitBoard = {};
    B.forEach(function (bd, bi) {
      bd.parts.forEach(function (p) {
        var um = /^unit of (.+)$/i.exec(p.kind.trim()), t = um ? 'unit' : kindOf(p.kind);
        if (um) p.boardName = um[1].trim();
        if (!t) { err(p.line, 'I do not know the kind "' + p.kind + '" (' + p.name + '). Use one of: ' + kindWords() + '.'); t = 'wire'; }
        p.t = t;
        p.opts.forEach(function (o) { if (!own(OPTS, o)) err(p.line, 'I do not know the option "(' + o + ')" on ' + p.name + '. The options are (on), (off), (low), (normal), (high), (sealed) and (hard to reach).'); });
        if (t === 'unit') {
          var bn = p.boardName || p.name, cb = own(boardOf, low(bn)) ? boardOf[low(bn)] : -1;
          if (cb < 0) err(p.line, p.name + ' is a unit, so it needs its own board: add "board ' + bn + ':" with its parts.');
          else if (own(unitBoard, cb)) err(p.line, 'The board ' + B[cb].name + ' is used by two units.');
          else { unitBoard[cb] = { b: bi, p: p }; p.child = cb; }
        }
      });
    });
    // A light, motor, output or gauge is an end of the line: what the player sees. The engine refuses a board where one
    // feeds another part, so say which (AI-written scenarios do this, a pump written as a motor).
    B.forEach(function (bd) {
      var t = {};
      bd.parts.forEach(function (p) { t[low(p.name)] = p; });
      bd.parts.forEach(function (p) {
        p.from.concat(p.needs.map(function (x) { return x.from; })).forEach(function (f) {
          var q = own(t, low(f)) ? t[low(f)] : null;
          if (q && (q.t === 'load' || q.t === 'meter')) err(p.line, p.name + ' is fed by ' + q.name + ', but ' + q.name + ' is ' + (/^[aeiou]/i.test(q.kind.trim()) ? 'an ' : 'a ') + q.kind + ': an end the player sees, so nothing can be fed by it. If it passes something on, make it a pump or a driver, and put the light, output or gauge after it.');
        });
      });
    });
    for (b = 1; b < nB; b++) if (B[b].name && !own(unitBoard, b)) err(B[b].line, 'The board "' + B[b].name + '" belongs to no unit. Add a part "' + B[b].name + ' = unit, fed by ..." on the board above it.');
    if (errors.length) return { ok: false, errors: errors };

    // Each board: resolve feeds, lay out, make engine parts. Out names of a child are reachable from its parent only.
    var boards = [], index = [];              // index[b][lowname] = part index on board b
    for (b = 0; b < nB; b++) {
      var made = layoutBoard(B[b], b);
      boards.push(made.board); index.push(made.index);
    }
    function layoutBoard(bd, bi) {
      var items = [], idx = {}, k, q;
      bd.ins.forEach(function (name, kk) { items.push({ name: name, t: 'in', k: kk, feeds: [], line: bd.line }); });
      bd.parts.forEach(function (p) { items.push({ name: p.name, t: p.t === 'unit' ? 'box' : p.t, src: p, feeds: p.from.slice(), needs: p.needs, line: p.line, child: p.child }); });
      // Ports: one for each out of each unit on this board, named as the out.
      bd.parts.forEach(function (p) {
        if (p.t !== 'unit' || p.child === undefined) return;
        var outs = B[p.child].outs;
        if (!outs.length) err(B[p.child].line, 'The board ' + B[p.child].name + ' gives nothing out. Add "out: Part name" with the part or parts that leave it.');
        outs.forEach(function (o, kk) { items.push({ name: o, t: 'port', k: kk, feeds: [p.name], line: p.line, portOf: p.name }); });
      });
      items.forEach(function (it, n) { var key = low(it.name) + (it.t === 'port' ? '' : ''); if (it.t === 'port') idx['port:' + low(it.name)] = n; else idx[low(it.name)] = n; });
      function find(name, line, who) {
        var kk = low(name);
        var isOut = items.some(function (x) { return x.t === 'port' && x.name === who && low(x.portOf) === kk; });   // a unit's own out
        if (own(idx, kk) && items[idx[kk]].t === 'box' && !isOut) {
          // Fed by a unit by its own name: that means its out, when it has one (AI-written machines do this).
          var outs = items.filter(function (x) { return x.t === 'port' && low(x.portOf) === kk; });
          if (outs.length === 1) return items.indexOf(outs[0]);
          err(line, who + ' is fed by the unit ' + name + '. Name what leaves it instead, one of its "out" names: ' + outs.map(function (x) { return x.name; }).join(', ') + '.');
          return -1;
        }
        if (own(idx, kk)) return idx[kk];
        if (own(idx, 'port:' + kk)) return idx['port:' + kk];
        if (own(byName, kk)) err(line, who + ' is fed by ' + name + ', which is on another board. A board can only use its own parts, its "in" names, and the "out" names of its units.');
        else err(line, who + ' is fed by "' + name + '", but no part has that name.');
        return -1;
      }
      items.forEach(function (it) {
        it.i = it.feeds.map(function (f) { return find(f, it.line, it.name); }).filter(function (x) { return x >= 0; });
        it.u = [];
        (it.needs || []).forEach(function (nd) {
          var ki = S.SUPPORT_KINDS.indexOf(nd.k), f = find(nd.from, it.line, it.name);
          if (ki < 0) err(it.line, it.name + ' needs "' + nd.k + '", which I do not know. A part can need power, an enable or a clock.');
          else if (f >= 0) { it.i.push(f); it.u.push(ki); }
        });
      });
      if (bi > 0 && unitBoard[bi]) {
        var want = unitBoard[bi].p.from.length;
        if (bd.ins.length !== want) err(bd.line, 'The unit ' + bd.name + ' is fed by ' + want + ' part' + (want === 1 ? '' : 's') + ', so its board needs "in:" with ' + want + ' name' + (want === 1 ? '' : 's') + ' (it has ' + bd.ins.length + ').');
      }
      // What to say when a part finds no room: the chain that pushed it past the right edge, with the steps that a
      // "needs ... from" line added (a part sits one step right of everything it takes, its needs included).
      function crowded(it) {
        var where = bd.name ? 'The board ' + bd.name : 'The board';
        if (!it.i.length || col[it.i[0]] < 0) return where + ' is too crowded at ' + it.name + ': at most ' + ROWS + ' parts in a column. Split part of it into a unit.';
        var c0 = 0;
        it.i.forEach(function (f) { c0 = Math.max(c0, col[f]); });
        if (c0 + 1 < COLS) return where + ' is too crowded at ' + it.name + ': at most ' + ROWS + ' parts side by side in a column. Split part of it into a unit.';
        var chain = [it.name], cur = it, viaNeed = false;
        for (var g = 0; g < 40 && cur.i && cur.i.length; g++) {
          var bq = -1;
          cur.i.forEach(function (f, j) { if (bq < 0 || col[f] > col[cur.i[bq]]) bq = j; });
          if (cur.u && bq >= cur.i.length - cur.u.length) viaNeed = true;   // the needs come after the plain feeds
          cur = items[cur.i[bq]]; chain.unshift(cur.name);
        }
        return where + ' is too wide at ' + it.name + ': ' + chain.join(' > ') + ' is ' + chain.length + ' steps, and the most is ' + COLS + '.' +
          (viaNeed ? ' A part that needs power, an enable or a clock from another part sits after that part too.' : '') + ' Shorten that chain, or move part of it into a unit.';
      }
      // Columns in dependency order; a loop is an error.
      var col = [], done = 0, n2 = items.length, guard = 0, used = [];
      for (k = 0; k < n2; k++) col.push(-1);
      for (k = 0; k < COLS; k++) used.push([]);
      while (done < n2 && guard++ < n2 + 2) {
        for (k = 0; k < n2; k++) {
          if (col[k] >= 0) continue;
          var it = items[k], c = 0, ready = true, ysum = 0;
          for (q = 0; q < it.i.length; q++) { if (col[it.i[q]] < 0) { ready = false; break; } c = Math.max(c, col[it.i[q]] + 1); ysum += items[it.i[q]].y; }
          if (!ready) continue;
          var want2 = it.i.length ? Math.round(ysum / it.i.length) : (it.t === 'in' ? it.k * 2 : used[0].length), placed = false;
          for (; c < COLS && !placed; c++) {
            if (used[c].length >= ROWS) continue;
            var best = -1, bd2 = 99;
            for (var y = 0; y < ROWS; y++) if (used[c].indexOf(y) < 0 && Math.abs(y - want2) < bd2) { bd2 = Math.abs(y - want2); best = y; }
            it.x = c; it.y = best; used[c].push(best); col[k] = c; placed = true; done++;
          }
          if (!placed) { err(it.line, crowded(it)); col[k] = 0; it.x = 0; it.y = 0; done++; }
        }
      }
      if (done < n2) err(bd.line, (bd.name ? 'On the board ' + bd.name + ', ' : '') + 'some parts feed each other in a circle (' + items.filter(function (x, kk) { return col[kk] < 0; }).map(function (x) { return x.name; }).slice(0, 4).join(', ') + '). A feed must run one way, from left to right.');
      var parts = items.map(function (it) {
        var o = { t: it.t, x: it.x || 0, y: it.y || 0, n: it.name, i: it.i };
        if (it.t === 'in' || it.t === 'port') o.k = it.k;
        if (it.t === 'box') o.b = it.child;
        var sp = it.src;
        if (sp) {
          if (it.t === 'switch') o.on = sp.opts.indexOf('off') >= 0 ? 0 : 1;
          if (it.t === 'limit') o.max = sp.opts.indexOf('low') >= 0 ? 1 : sp.opts.indexOf('high') >= 0 ? 3 : 2;
          if (sp.opts.indexOf('sealed') >= 0) o.s = 1;
          if (sp.opts.indexOf('hard to reach') >= 0) o.b = it.t === 'box' ? o.b : 1;
          if (it.u.length) o.u = it.u;
        }
        return o;
      });
      var board = { id: (bd.name || 'TOP').replace(/[^A-Za-z0-9]/g, '').slice(0, 10).toUpperCase() || 'B' + bi, name: bd.name || (doc.title || 'System'), parts: parts };
      if (bi > 0) board.outs = bd.outs.map(function (o) { var f = own(idx, low(o)) ? idx[low(o)] : own(idx, 'port:' + low(o)) ? idx['port:' + low(o)] : -1; if (f < 0) err(bd.line, 'The board ' + bd.name + ' gives out "' + o + '", but it has no part of that name.'); return f; }).filter(function (x) { return x >= 0; });
      if (bd.boxes.length) board.modules = bd.boxes.map(function (bx, n) {
        return { id: 'm' + n, name: bx.name.slice(0, S.LIMITS2.mname), line: '', parts: bx.parts.map(function (pn) { var f = own(idx, low(pn)) ? idx[low(pn)] : -1; if (f < 0) err(bx.line, 'The box ' + bx.name + ' covers "' + pn + '", which is not a part of this board.'); return f; }).filter(function (x) { return x >= 0; }) };
      });
      // The manual: the system text and a line per part that has a note.
      var notes = {};
      items.forEach(function (it, n) { if (it.src && it.src.note) notes[n] = it.name + ': ' + it.src.note; });
      if (Object.keys(notes).length || (bi === 0 && doc.system)) board.manual = { system: bi === 0 ? doc.system : '', modules: {}, parts: notes, notes: [] };
      return { board: board, index: idx };
    }
    // The fault.
    var fault = null;
    if (doc.fault) {
      var fk = low(doc.fault.part), where = own(byName, fk) ? byName[fk] : null;
      if (!where || where.what === 'in') err(doc.fault.line, 'The fault names "' + doc.fault.part + '", but no part has that name.');
      else {
        var fb = where.b, fp = index[fb][fk], part = boards[fb].parts[fp], src = where.what;
        if (part.t === 'box') err(doc.fault.line, 'The fault must be on a part, not on the unit ' + doc.fault.part + '. Name the part inside it.');
        else {
          var mode = faultMode(doc.fault.how, part, boards[fb].parts), every = [];
          boards.forEach(function (bx) { bx.parts.forEach(function (q2) { if (q2.t !== 'box' && q2.t !== 'port' && q2.t !== 'in') every.push(q2); }); });
          var flags = { modes2: doc.rules.indexOf('extended') >= 0 ? 1 : 0, modes3: doc.rules.indexOf('inputs') >= 0 ? 1 : 0, parts: every };
          if (mode < 0) err(doc.fault.line, 'I do not know the fault "' + doc.fault.how + '". Use one of: ' + faultWords(part, flags) + '.');
          else if (!S.modeOk(part.t, mode, flags, S.mainIns(part))) err(doc.fault.line, doc.fault.part + ' cannot fail as "' + doc.fault.how + '". It can fail as: ' + faultWords(part, flags) + '.');
          else fault = [fb, fp, mode];
        }
        void src;
      }
    } else if (!doc.inspection) err(0, 'There is no fault. Add a line such as "fault: Breaker 3, tripped", or "inspection: yes" for a check where nothing may be wrong.');
    if (errors.length) return { ok: false, errors: errors };

    var skin = own(SHOPS, low(doc.shop)) ? SHOPS[low(doc.shop)] : 'electric';
    if (doc.shop && !own(SHOPS, low(doc.shop))) err(0, 'I do not know the shop "' + doc.shop + '". Use one of: ' + SHOP_NAMES.join(', ') + '.');
    var out = { ok: !errors.length, errors: errors, skin: skin, meta: { scene: doc.scene, how: doc.how, ask: doc.ask } };
    var m2 = doc.rules.indexOf('extended') >= 0, m3 = doc.rules.indexOf('inputs') >= 0;
    if (nB === 1) {
      var bd0 = boards[0], rig = { v: 2, title: doc.title || 'Untitled', story: doc.story || '', author: '', skin: skin, cols: COLS, rows: ROWS, parts: bd0.parts, modules: bd0.modules || [], fault: fault ? [fault[1], fault[2]] : null };
      if (bd0.manual) rig.manual = bd0.manual;
      if (doc.ask.length) rig.questions = Math.min(doc.ask.length, S.QUESTIONS_MAX || 12);   // the "ask:" lines, asked on the bench
      if (doc.inspection) rig.inspect = 1;
      if (m2) rig.modes2 = 1;
      if (m3) rig.modes3 = 1;
      out.kind = 'rig'; out.rig = rig;
    } else {
      var tree = { v: 3, title: doc.title || 'Untitled', story: doc.story || '', author: '', skin: skin, fault: fault, boards: boards };
      if (m2) tree.modes2 = 1;
      if (m3) tree.modes3 = 1;
      out.kind = 'tree'; out.tree = tree;
    }
    return out;
  }
  function faultMode(how, part, parts) {
    var w = low(how), m, k;
    if ((m = /^ignores\s+(.+)$/.exec(w))) {
      var nm = S.mainIns(part);
      for (k = 0; k < nm; k++) if (parts[part.i[k]] && low(parts[part.i[k]].n) === m[1]) return S.MODES.indexOf('deaf' + (k + 1));
      return -1;
    }
    if (S.MODES.indexOf(w) >= 0) return S.MODES.indexOf(w);
    for (var mode in FAULTS) if (FAULTS[mode].indexOf(w) >= 0) return S.MODES.indexOf(mode);
    return -1;
  }
  function faultWords(part, flags) {
    var out = [], nm = S.mainIns(part), deaf = false;
    S.MODES.forEach(function (mode, mi) {
      if (!S.modeOk(part.t, mi, flags, nm)) return;
      if (/^deaf/.test(mode)) deaf = true; else if (own(FAULTS, mode)) out.push(FAULTS[mode][0]);
    });
    if (deaf) out.push('ignores <the name of one of its feeds>');
    return out.join(', ');
  }

  /* ---------- read: text -> a judged job ---------- */
  /* Why the engine refused what build made, where that can be told. sanitize only says no, and these are limits build
     does not check (a one-part text is still a board being written, for the Board view's preview): a board of one
     part, a board over the limit once each "out" of its units takes its place, a box that covers nothing, a part under
     two boxes, too many boxes. boards: the engine boards build made; doc.boards has their names and lines. */
  function refused(boards, doc) {
    var out = [];
    boards.forEach(function (bd, bi) {
      var src = doc.boards[bi] || {}, where = src.name ? 'The board ' + src.name : 'The board', line = src.line || 0, n = bd.parts.length;
      var mods = bd.modules || [], boxes = src.boxes || [], under = {};
      if (boards.length === 1 && n < 2) out.push({ line: line, msg: where + ' has one part. It needs at least two: where it starts, and something fed by it.' });
      if (n > S.LIMITS2.parts) out.push({ line: line, msg: where + ' has ' + n + ' parts, counting each "out" of its units as one. The most is ' + S.LIMITS2.parts + ': move some of them into a unit.' });
      if (mods.length > S.LIMITS2.modules) out.push({ line: line, msg: where + ' has ' + mods.length + ' boxes. The most is ' + S.LIMITS2.modules + '.' });
      mods.forEach(function (m, k) {
        var bl = (boxes[k] && boxes[k].line) || line, name = (boxes[k] && boxes[k].name) || m.name;
        if (!m.parts.length) out.push({ line: bl, msg: 'The box ' + name + ' covers no parts. Write the parts it covers after the colon: box ' + name + ': Part, Part.' });
        m.parts.forEach(function (q) {
          var pn = bd.parts[q] ? bd.parts[q].n : 'A part';
          if (!own(under, q)) under[q] = name;
          else out.push({ line: bl, msg: under[q] === name ? 'The box ' + name + ' names ' + pn + ' twice.' : pn + ' is under two boxes, ' + under[q] + ' and ' + name + '. A part can be under one.' });
        });
      });
    });
    return out.slice(0, 30);
  }
  function read(text) {
    var P = parse(text);
    if (!P.ok) {
      // Say everything at once: what the lines got wrong, and what the parts get wrong, in line order.
      var all = P.errors.slice();
      if (P.doc.boards.length) { try { (build(P.doc).errors || []).forEach(function (e) { if (!all.some(function (x) { return x.msg === e.msg; }) && !/^There is no fault/.test(e.msg)) all.push(e); }); } catch (e2) { /* the lines' own mistakes are enough */ } }
      all.sort(function (a, b) { return (a.line || 1e9) - (b.line || 1e9); });
      return { ok: false, stage: 'read', errors: all.slice(0, 30), doc: P.doc };
    }
    var Bd = build(P.doc);
    if (!Bd.ok) return { ok: false, stage: 'build', errors: Bd.errors, doc: P.doc };
    var out = { ok: false, stage: 'check', errors: [], doc: P.doc, kind: Bd.kind, skin: Bd.skin, meta: Bd.meta }, v = null;
    try {
      if (Bd.kind === 'rig') {
        var manual = Bd.rig.manual, rig = S.sanitize2(Bd.rig);
        if (!rig) {
          out.errors = refused([{ parts: Bd.rig.parts, modules: Bd.rig.modules }], P.doc);
          if (!out.errors.length) out.errors.push({ line: 0, msg: 'The board could not be built. Check that every part has the right number of feeds for its kind.' });
          return out;
        }
        rig.skin = Bd.skin;
        if (manual) rig.manual = manual;
        v = S.validate(rig, 200000); out.rig = rig;
      } else {
        var tree = L.sanitize(Bd.tree);
        if (!tree) out.errors = refused(Bd.tree.boards, P.doc);
        if (!tree && out.errors.length) return out;
        if (!tree) { out.errors.push({ line: 0, msg: 'The system could not be built. Check that every unit has a board, that boards nest at most ' + L.MAX_LEVELS + ' deep, and that every part has the right number of feeds for its kind.' }); return out; }
        tree.skin = Bd.skin;
        Bd.tree.boards.forEach(function (bd, bi) { if (bd.manual && tree.boards[bi]) tree.boards[bi].manual = bd.manual; });
        v = L.validate(tree, 200000); out.tree = tree;
      }
    } catch (e) { out.errors.push({ line: 0, msg: 'The checker stopped on this scenario. Make it smaller, and tell us what you wrote.' }); return out; }
    out.v = v;
    if (!v || !v.ok) { (v && v.errors ? v.errors : ['It is not a fair job yet.']).forEach(function (e) { out.errors.push({ line: 0, msg: e }); }); return out; }
    out.ok = true;
    return out;
  }

  /* ---------- write: a rig or a tree -> the sheet ---------- */
  function write(job, meta) {
    meta = meta || {};
    var tree = L.isTree(job) ? job : L.fromRig(job), flat = !L.isTree(job), lost = [], out = ['KAPUT SCENARIO'], B;
    // A name may hold = , ; or | on a board ("called," in a sentence), and not in a sheet: they are left out here.
    // So is what the reader would take for something else: a name that starts with # (a comment line), one that
    // opens like a key line ("Note: fuse", "in:x", "box a: b"), and " -- ", which starts a note wherever the name is
    // a feed. A board's name loses brackets (read as options after "unit of") and a box's name its colon.
    var colonRe = /^(?:[a-z ]+:(?:\s|$)|(?:in|out|fault|box\s[^:]*):)/i, dashRe = /(^|\s)-{2,}(?=\s|$)/;
    function badName(n) { n = String(n || ''); return /[=,;|]/.test(n) || /^\s*#/.test(n) || dashRe.test(n) || colonRe.test(n) || /^kaput\s+scenario\b/i.test(n); }
    function badBoard(n) { n = String(n || ''); return /[();]/.test(n) || dashRe.test(n); }
    function badBox(n) { n = String(n || ''); return /[:=]/.test(n); }
    if (tree.boards.some(function (b, bi) { return (bi > 0 && badBoard(b.name)) || b.parts.some(function (p) { return badName(p.n); }) || (b.modules || []).some(function (m) { return m && badBox(m.name); }); })) {
      tree = JSON.parse(JSON.stringify(tree));
      tree.boards.forEach(function (b, bi) {
        b.parts.forEach(function (p, i) {
          if (!badName(p.n)) return;
          var n = String(p.n).replace(/[=,;|]+/g, ' ');
          if (colonRe.test(n.trim())) n = n.replace(/:+/g, ' ');
          n = n.replace(/(^|\s)-{2,}(?=\s|$)/g, '$1-').replace(/^[#\s]+/, '').replace(/^(kaput)\s+(scenario)\b/i, '$1-$2').replace(/\s+/g, ' ').trim() || 'Part ' + (i + 1);
          p.n = b.parts.some(function (q) { return q !== p && q.n === n; }) ? n + ' ' + (i + 1) : n;
        });
        if (bi > 0 && badBoard(b.name)) b.name = String(b.name).replace(/[();]+/g, ' ').replace(/(^|\s)-{2,}(?=\s|$)/g, '$1-').replace(/\s+/g, ' ').trim() || b.name;
        (b.modules || []).forEach(function (m) { if (m && badBox(m.name)) m.name = String(m.name).replace(/[:=]+/g, ' ').replace(/\s+/g, ' ').trim() || m.name; });
      });
    }
    B = tree.boards;
    function line(k, v) { if (v) out.push(k + ': ' + String(v).replace(/\s+/g, ' ').trim()); }
    line('title', tree.title);
    line('shop', meta.shop || (own(SKIN_SHOP, tree.skin || (flat && job.skin)) ? SKIN_SHOP[tree.skin || job.skin] : ''));
    line('story', tree.story);
    line('scene', meta.scene);
    var man0 = B[0].manual || (flat && job.manual) || null;
    line('system', man0 && man0.system);
    if (meta.how && meta.how.b) line('how it works', (meta.how.h || 'How it works') + ' | ' + String(meta.how.b).replace(/\n+/g, ' '));
    (meta.ask || []).forEach(function (x) { line('ask', x.q + ' | ' + x.a); });
    if (flat && job.inspect) line('inspection', 'yes');
    var rules = [];
    if (tree.modes2 || (flat && job.modes2)) rules.push('extended');
    if (tree.modes3 || (flat && job.modes3)) rules.push('inputs');
    if (rules.length) line('rules', rules.join(', '));
    if (flat) ['senses', 'free', 'kills', 'limit', 'portions', 'compare', 'shop', 'time'].forEach(function (k) { if (job[k] !== undefined && job[k] !== null && !(k === 'shop' && typeof job[k] === 'string')) lost.push(k); });
    B.forEach(function (bd, bi) {
      out.push('');
      out.push(bi === 0 ? 'parts:' : 'board ' + bd.name + ':');
      var P = bd.parts, ins = P.filter(function (p) { return p.t === 'in'; }).sort(function (a, b2) { return a.k - b2.k; });
      if (ins.length) out.push('  in: ' + ins.map(function (p) { return p.n; }).join(', '));
      // A port is written as the part it reads, however many units down that part sits.
      function deepName(bb, q) {
        var f = B[bb].parts[q];
        if (f.t !== 'port') return f.n;
        var child = B[bb].parts[f.i[0]].b;
        return deepName(child, B[child].outs[f.k]);
      }
      function feedName(q) { return deepName(bi, q); }
      P.forEach(function (p, pi) {
        if (p.t === 'in' || p.t === 'port') return;
        var nm = p.t === 'box' ? p.i.length : S.mainIns(p), kind = p.t === 'box' ? (B[p.b].name !== p.n ? 'unit of ' + B[p.b].name : 'unit') : KINDS[p.t][0], opts = [];
        if (p.t === 'switch') opts.push(p.on ? 'on' : 'off');
        if (p.t === 'limit' && p.max && p.max !== 2) opts.push(p.max === 1 ? 'low' : 'high');
        if (p.s) opts.push('sealed');
        if (p.b && p.t !== 'box') opts.push('hard to reach');
        var s = '  ' + p.n + ' = ' + kind + (opts.length ? ' (' + opts.join(', ') + ')' : '');
        if (nm) s += ', fed by ' + p.i.slice(0, nm).map(feedName).join(', ');
        if (p.u && p.u.length) s += '; needs ' + p.u.map(function (k, x) { return ['power', 'an enable', 'a clock'][k] + ' from ' + feedName(p.i[nm + x]); }).join(', ');
        var mp = bd.manual || (bi === 0 && flat && job.manual) || null, note = mp && mp.parts && mp.parts[pi];
        if (typeof note === 'string') { note = note.replace(/\s+/g, ' ').trim(); if (note.toLowerCase().indexOf(p.n.toLowerCase() + ':') === 0) note = note.slice(p.n.length + 1).trim(); if (note) s += ' -- ' + note; }
        out.push(s);
      });
      (bd.modules || []).forEach(function (m) { if (m.sub && m.sub.length) lost.push('boxes inside the box ' + m.name); out.push('  box ' + m.name + ': ' + m.parts.map(function (q) { return P[q].n; }).join(', ')); });
      if (bi > 0) out.push('  out: ' + (bd.outs || []).map(feedName).join(', '));
    });
    var F = tree.fault;
    if (F) {
      var fp = B[F[0]].parts[F[1]], mode = typeof F[2] === 'number' ? S.MODES[F[2]] : F[2], how = own(FAULTS, mode) ? FAULTS[mode][0] : mode, dm = /^deaf([1-4])$/.exec(mode);
      if (dm) { var fq = fp.i[+dm[1] - 1], walk = function (bb, q) { var f = B[bb].parts[q]; if (f.t !== 'port') return f.n; var ch = B[bb].parts[f.i[0]].b; return walk(ch, B[ch].outs[f.k]); }; how = 'ignores ' + walk(F[0], fq); }
      out.push(''); out.push('fault: ' + fp.n + ', ' + how);
    }
    return { text: out.join('\n') + '\n', lost: lost };
  }

  /* ---------- the texts the Make screen offers ---------- */
  var TEMPLATE = [
    'KAPUT SCENARIO',
    'title: Garage fridge runs warm',
    'shop: Appliance repair',
    'story: The fridge in the garage runs warm and its compressor stutters. The shop light on the same outlet is steady.',
    'scene: A detached garage in summer. The fridge is plugged into an old outlet through an extension cord.',
    'system: The panel feeds the garage outlet through a breaker. The shop light and the fridge both plug into that outlet. The cold control starts the compressor when the fridge is warm.',
    'how it works: Why a fridge needs a good outlet | A compressor draws a lot of current as it starts. A worn cord or a loose plug that still runs a lamp can starve it.',
    'ask: Does the light inside the fridge work? | Yes, it comes on when I open the door.',
    '',
    'parts:',
    '  Panel        = power source',
    '  Breaker 3    = breaker, fed by Panel',
    '  Garage outlet = outlet, fed by Breaker 3',
    '  Shop light   = light, fed by Garage outlet',
    '  Ext cord     = cord, fed by Garage outlet         -- an old, thin extension cord',
    '  Cold control = switch (on), fed by Ext cord        -- closes when the fridge is warm',
    '  Compressor   = motor, fed by Cold control',
    '  Door switch  = switch (off), fed by Ext cord     -- the fridge door is shut',
    '  Fridge light = light, fed by Door switch',
    '',
    'fault: Ext cord, bad connection',
    ''
  ].join('\n');
  // A whole machine, as an example of units: the board inside the pump unit.
  var EXAMPLE = [
    'KAPUT SCENARIO',
    'title: Pump will not run',
    'shop: Home plumbing',
    'story: The pump does not run and the tap is dry. The power lamp is lit.',
    '',
    'parts:',
    '  Wall power = power source',
    '  Power lamp = light, fed by Wall power',
    '  Float      = switch (on), fed by Wall power',
    '  Pump unit  = unit, fed by Wall power, Float',
    '  Tap        = output, fed by Flow',
    '',
    'board Pump unit:',
    '  in: Unit power, Run signal',
    '  Start relay = needs both, fed by Unit power and Run signal',
    '  Motor lead  = wire, fed by Start relay',
    '  Pump motor  = driver, fed by Motor lead',
    '  Flow        = pipe, fed by Pump motor',
    '  out: Flow',
    '',
    'fault: Motor lead, broken',
    ''
  ].join('\n');
  var SPEC = [
    'A Kaput scenario is a broken system and one fault. The player reads what is free, measures, and names the part.',
    '',
    'THE FILE. Plain text. Lines that start with # are notes to yourself.',
    '  title:       a short name for the job, at most ' + S.LIMITS2.title + ' characters',
    '  shop:        one of ' + SHOP_NAMES.join(', '),
    '  story:       what the customer says, at most ' + S.LIMITS2.story + ' characters (two or three short sentences). It must be true to what can be seen at the start, and must not name the faulty part.',
    '  scene:       where we are, a few sentences (optional)',
    '  system:      how the healthy system works (optional; it becomes the manual)',
    '  how it works: Heading | what the player learns, shown after the job is solved (optional)',
    '  ask:         A question? | The answer.   (optional, up to twelve)',
    '  inspection:  yes   if nothing may be wrong and the player has to prove it',
    '',
    'PARTS. After "parts:", one line for each part:   Name = kind, fed by Other part',
    '  Names: at most ' + LABEL + ' characters, every name different. Call a part by what it is (Fuel pump, Door switch).',
    '  A part can be fed by one part, or by two: "fed by A and B".',
    '  Options in brackets: (on) or (off) for a switch; (low) or (high) for a cutoff; (sealed); (hard to reach).',
    '  What a part needs besides its feed:  "; needs power from X, an enable from Y, a clock from Z".',
    '  A note for the manual after two dashes:  " -- what this part is".',
    '',
    'KINDS, and what each does:',
    '  power source      where it starts',
    '  wire, pipe, step  passes on what it gets (cable, lead, cord, line, hose, duct, outlet, connector)',
    '  switch, valve     on passes, off stops (button, key, tap, lever)',
    '  fuse, breaker     passes until it fails (safety, cutout)',
    '  regulator         holds its output steady, and hides a weak feed (transformer, thermostat, dimmer)',
    '  driver            brings its output back to normal (relay, pump, booster, chip, board)',
    '  filter            smooths it',
    '  needs both        fed by two parts, works only with both (up to four: "needs all")',
    '  either            fed by two parts, works with either',
    '  takes over        on when its feed is off (a standby)',
    '  cutoff            trips when its feed is above its setting',
    '  sensor            reports the level it senses',
    '  light, motor, output   something the player can see for free. An end: nothing can be fed by it (a pump that pushes water on is a pump)',
    '  gauge             a reading the player gets for free. Also an end',
    '  changeover        fed by A, B and a select line: passes A, or B when the select line is on',
    '  two of three      fed by three, gives the middle one',
    '  compares          fed by A and B: on while A is above B',
    '  unit              a box with its own board inside (see below); "unit of Board name" if the board is named differently',
    '',
    'A CLOSED COVER over some parts of a board:   box Name: Part, Part',
    '',
    'A WHOLE MACHINE. A part of kind "unit" has its own board:',
    '  board Unit name:',
    '    in: one name for each feed of the unit, in order',
    '    ...its parts...',
    '    out: the part or parts that leave the unit',
    '  The board above uses the "out" names as feeds, not the name of the unit itself. Each out takes a step of its own there, so a unit counts as two steps. Units can sit inside units, ' + L.MAX_LEVELS + ' levels deep.',
    '',
    'THE FAULT.   fault: Part name, how it failed',
    '  broken, stuck on, weak, bad connection, shorted, noisy, running high, trips early, reads low,',
    '  ignores <one of its feeds>, bridged inputs. Not every part can fail every way; the checker says which.',
    '',
    'WHAT MAKES IT FAIR. Kaput checks every scenario and tells you what to change.',
    '  - Something must look wrong at the start: give the board lights, gauges or outputs.',
    '  - The fault must be provable: every other explanation must be ruled out by some reading.',
    '  - At most ' + S.LIMITS2.parts + ' parts on a board, ' + COLS + ' steps from left to right, ' + ROWS + ' parts side by side, ' + S.LIMITS2.switches + ' switches.',
    '  - A good job takes two to six readings. A lamp on a branch that still works makes it interesting.'
  ].join('\n');
  var PROMPT = [
    'You are helping me write a scenario for Kaput, a troubleshooting puzzle game. A scenario is a real system with one',
    'fault. The player sees what a customer would see, takes measurements, and names the part that failed.',
    '',
    'First ask me, one question at a time if I have not said: what system it is, what goes wrong from the customer\'s',
    'point of view, and how much detail I want (one board of up to 24 parts, or a whole machine with units inside it).',
    'Then work out the real parts, what feeds what, and a realistic fault, and write the scenario.',
    '',
    'Rules for a good scenario:',
    '- Use the real names a technician would use, at most 16 characters each, every name different.',
    '- Everything flows one way, from sources on the left to outputs on the right. No loops.',
    '- Give the customer things to see for free: lights, gauges, outputs. At least one must look wrong at the start,',
    '  and one on a branch that still works makes the puzzle better.',
    '- The story is what the customer says. It must match what is visible, must not name the faulty part or how it',
    '  failed, and may include a wrong guess about the cause.',
    '- One fault only. Pick one a real technician meets, not the first part in the chain.',
    '- If the fault only shows when a switch is set a certain way, put that switch on the board.',
    '- Write the "system" line so that it explains the healthy machine without naming the fault.',
    '- Make the player measure to find it: put two or three plain parts (a wire, pipe, hose, connector or filter) on the',
    '  path between the fault and what shows it, so several parts could explain what is seen.',
    '- Keep every board small: count the steps along its longest chain, a unit as two, and stay at ' + COLS + ' or fewer.',
    '  A part comes one step after everything it takes, its "needs ... from" parts included.',
    '  Past that, move a group of parts into a unit with its own board.',
    '',
    'Answer with the scenario in a single code block, and nothing after it. The block starts with the line',
    'KAPUT SCENARIO and holds only the scenario, never these instructions. The format:',
    '',
    SPEC.split('\n\n').slice(1).join('\n\n'),    // without its opening sentence, which readers took for a first line
    '',
    'An example of one board:',
    '',
    TEMPLATE,
    'An example of a whole machine with a unit:',
    '',
    EXAMPLE
  ].join('\n');

  var api = { parse: parse, build: build, read: read, write: write, toJSON: toJSON, unwrap: unwrap, kindOf: kindOf, KINDS: KINDS, FAULTS: FAULTS, SHOPS: SHOPS, SKIN_SHOP: SKIN_SHOP, SHOP_NAMES: SHOP_NAMES,
    SPEC: SPEC, TEMPLATE: TEMPLATE, EXAMPLE: EXAMPLE, PROMPT: PROMPT, MAX_TEXT: MAX_TEXT };
  if (node) module.exports = api;
  else root.KaputSheet = api;
})(typeof window !== 'undefined' ? window : globalThis);
