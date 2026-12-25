/* Shop themes: every shop gets its own colour, bench surface and a drawn banner, so a kitchen does not look like a
   garage. Looks only: no rule, score or saved value changes here.

   How it plugs in
   - thShopFor() names the shop of the screen being drawn: a shop's page, one of its sets, a job from one of its sets
     (flat or deep), and Play for the shop the player picked. Other screens have no theme.
   - An AFTER_RENDER hook adds `th th-<shop>` to the app's root. src/ext/svc-themes.css hangs everything off those
     classes: the accent `--th`, the page wash, the bench surface, the signal colour on the board.
   - thArt(id) is the banner drawing (an inline SVG, 200 x 80, line art in the shop's colour). The shop page and the
     set page place it in a `.th-hero` (src/ext/shell.js). A shop tile carries `th-<shop>` for its own colour.
   - Motion: the root gets `th-enter` only when the screen changed and `th-pop` only when a panel opened, so a redraw
     after a click never replays an animation. All motion sits behind prefers-reduced-motion in the CSS.
   A new shop adds an entry to TH_ART and a colour (and, if it wants one, a bench surface) in the CSS. A shop without
   an entry still works: it keeps the look of its skin. */
var TH_ART = {
  auto: '<path d="M16 70h168M40 70v-6M132 70v-6M30 64h114"/><path class="f" d="M30 56h10a9 9 0 0 1 18 0h46a9 9 0 0 1 18 0h16V44l-18-5-13-15H70L52 39l-22 5z"/><path d="M73 28L61 39h28V28zM95 28v11h24l-9-11z"/><circle cx="49" cy="56" r="6"/><circle cx="113" cy="56" r="6"/><path class="f" d="M158 48h26v22h-26z"/><path d="M158 56h26M168 56v4h6v-4M164 48v-6h14v6"/><path d="M160 14a9 9 0 0 0 9 12l-3 14h6l-3-14a9 9 0 0 0 9-12l-5 6h-8z"/>',
  plumbing: '<path class="f" d="M18 22a10 4 0 0 1 20 0v42a10 4 0 0 1-20 0z"/><path d="M18 22a10 4 0 0 0 20 0M28 18V8h22M22 48h12"/><path class="f" d="M62 40h76l-6 17a9 9 0 0 1-9 6H77a9 9 0 0 1-9-6z"/><path d="M100 40V25a8 8 0 0 1 16 0v3M93 25h14M100 63v4a6 6 0 0 0 12 0v-2h46V10M152 22h12M152 50h12"/><circle cx="158" cy="36" r="5"/><path class="f" d="M116 31c0 0 3 3.6 3 5.6a3 3 0 0 1-6 0c0-2 3-5.6 3-5.6z"/><path d="M174 70h12M176 64h8M176 58h8"/>',
  electrical: '<rect class="f" x="20" y="10" width="46" height="60" rx="3"/><path d="M28 21h12M28 30h12M28 39h12M28 48h12M46 21h12M46 30h12M46 39h12M46 48h12M28 59h30"/><path d="M66 40h24V28h22"/><rect class="f" x="112" y="14" width="24" height="30" rx="3"/><path d="M120 22v7M128 22v7M124 36v.5"/><path class="f" d="M179 44a12 12 0 1 0-14 0c2 2 3 5 3 8h8c0-3 1-6 3-8z"/><path d="M168 56h8M169 60h6M172 12V7M187 19l4-3M157 19l-4-3M124 44v14h30"/><path d="M96 56l-5 8h7l-4 7"/>',
  cooking: '<path d="M16 58h170M28 58v12h112V58"/><circle cx="44" cy="64" r="2.5"/><circle cx="58" cy="64" r="2.5"/><circle cx="110" cy="64" r="2.5"/><circle cx="124" cy="64" r="2.5"/><path class="f" d="M50 36h44v16a6 6 0 0 1-6 6H56a6 6 0 0 1-6-6z"/><path d="M44 40h6M94 40h6M54 36a18 7 0 0 1 36 0M72 29v-3M62 20c-3-4 3-6 0-10M82 20c-3-4 3-6 0-10"/><path class="f" d="M108 50h34v4a4 4 0 0 1-4 4h-26a4 4 0 0 1-4-4z"/><path d="M142 52h20"/><path class="f" d="M166 34h14l2 24h-18z"/><path d="M168 34a5 5 0 0 1 10 0M171 40v.5M175 40v.5M173 44v.5"/><path d="M156 12v18M152 12v8a4 4 0 0 0 8 0v-8"/>',
  hvac: '<rect class="f" x="22" y="26" width="58" height="44" rx="3"/><circle cx="51" cy="48" r="16"/><path d="M51 32v32M35 48h32M39.700 36.700l22.600 22.600M62.300 36.700L39.700 59.300M80 60h14v10M16 70h84"/><circle class="f" cx="116" cy="28" r="13"/><path d="M116 28l6-7M108 22v.5M116 19v.5M124 22v.5"/><rect class="f" x="146" y="12" width="38" height="24" rx="2"/><path d="M151 19h28M151 24h28M151 29h28M156 42c-3 5 3 6 0 12M166 42c-3 5 3 6 0 12M176 42c-3 5 3 6 0 12"/><path d="M116 54v14M109 58l14 6M123 58l-14 6"/>',
  appliance: '<path d="M16 70h172"/><rect class="f" x="26" y="22" width="48" height="48" rx="3"/><path d="M26 32h48M60 27h8"/><circle cx="50" cy="51" r="13"/><circle cx="50" cy="51" r="7"/><circle cx="33" cy="27" r="1.200"/><circle cx="39" cy="27" r="1.200"/><rect class="f" x="92" y="8" width="36" height="62" rx="3"/><path d="M92 30h36M98 16v9M98 36v14"/><rect class="f" x="146" y="34" width="38" height="36" rx="2"/><path d="M146 45h38M152 51h26v13h-26z"/><circle cx="153" cy="40" r="1.500"/><circle cx="161" cy="40" r="1.500"/><circle cx="169" cy="40" r="1.500"/><circle cx="177" cy="40" r="1.500"/>',
  baking: '<path d="M16 70h172"/><path class="f" d="M28 66V48c0-9 6-13 14-13h34c8 0 14 4 14 13v18z"/><path d="M42 39l5 9M57 37l5 9M72 39l5 9"/><g transform="rotate(-24 128 50)"><rect class="f" x="106" y="44" width="44" height="12" rx="6"/><path d="M96 50h10M150 50h10"/></g><path class="f" d="M160 50h26l-4 18h-18z"/><path d="M158 50a15 12 0 0 1 30 0zM173 38v-5M166 54l1 10M173 54v10M180 54l-1 10"/><path d="M100 18v.5M108 12v.5M116 20v.5M92 26v.5M124 14v.5"/>',
  computers: '<rect class="f" x="26" y="14" width="58" height="38" rx="3"/><path d="M46 68h18M55 52v16M34 24h18M34 31h30M34 38h12M56 38h14"/><rect class="f" x="98" y="18" width="24" height="50" rx="2"/><path d="M104 26h12M104 32h12"/><circle cx="110" cy="56" r="3"/><rect class="f" x="140" y="54" width="46" height="13" rx="3"/><path d="M150 54V42M176 54V42M152 30a16 16 0 0 1 22 0M157 36a9 9 0 0 1 12 0"/><circle cx="148" cy="60.500" r="1.300"/><circle cx="155" cy="60.500" r="1.300"/><path d="M122 62h18"/>',
  clinical: '<rect class="f" x="26" y="16" width="38" height="54" rx="3"/><path d="M38 16v-5h14v5M33 30h24M33 38h24M33 46h24M33 54h14"/><path d="M72 46h16l5-16 9 30 6-22 4 8h20"/><path class="f" d="M150 30c0-9 12-9 12 0 0-9 12-9 12 0 0 10-12 18-12 18s-12-8-12-18z"/><path d="M150 64h24M162 58v12"/><path d="M90 12h10v8h8v10h-8v0M90 12v8h-8v10h8"/>',
  money: '<path class="f" d="M28 10h38v60l-6.300-4-6.300 4-6.400-4-6.300 4-6.300-4-6.400 4z"/><path d="M35 22h24M35 30h24M35 38h14M53 38h6M35 50h24"/><rect class="f" x="84" y="16" width="38" height="54" rx="3"/><path d="M90 22h26v11H90z"/><circle cx="93" cy="43" r="1.800"/><circle cx="103" cy="43" r="1.800"/><circle cx="113" cy="43" r="1.800"/><circle cx="93" cy="52" r="1.800"/><circle cx="103" cy="52" r="1.800"/><circle cx="113" cy="52" r="1.800"/><circle cx="93" cy="61" r="1.800"/><circle cx="103" cy="61" r="1.800"/><circle cx="113" cy="61" r="1.800"/><path class="f" d="M142 46a20 6 0 0 1 40 0v18a20 6 0 0 1-40 0z"/><path d="M142 46a20 6 0 0 0 40 0M142 55a20 6 0 0 0 40 0"/><path d="M152 26a10 10 0 1 0 20 0a10 10 0 1 0-20 0M162 21v10M165 23.500c-2-1.500-6-1-6 1s6 1 6 3-4 2.500-6 1"/>',
  grammar: '<path class="f" d="M24 22c13-6 26-6 38 0v46c-12-6-25-6-38 0zM100 22c-13-6-26-6-38 0v46c12-6 25-6 38 0z"/><path d="M32 33c7-2 14-2 21 0M32 43c7-2 14-2 21 0M32 53c7-2 14-2 21 0M71 33c7-2 14-2 21 0M71 43c7-2 14-2 21 0"/><g transform="rotate(-38 146 40)"><path class="f" d="M116 34h48l10 6-10 6h-48z"/><path d="M124 34v12M164 34v12"/></g><path d="M112 66q5-6 10 0t10 0 10 0 10 0 10 0 10 0"/><path d="M171 12c-5 2-7 6-7 11h6v-5M183 12c-5 2-7 6-7 11h6v-5"/>',
  garden: '<path d="M16 70h172"/><path class="f" d="M38 48h32l-4 22H42z"/><path d="M35 42h38v6H35zM54 42V22"/><path class="f" d="M54 32c-11 0-15-8-15-13 9 0 15 5 15 13zM54 26c9 0 14-6 14-13-9 0-14 6-14 13z"/><path class="f" d="M98 40h34v30H98z"/><path d="M132 47l24-12M153 30l7 9M98 46c-13 0-13 17 0 17M104 40c0-8 22-8 22 0"/><circle class="f" cx="176" cy="16" r="7"/><path d="M176 3v3M176 26v3M163 16h3M186 16h3M167 7l2 2M185 7l-2 2"/><path d="M160 70v-9c0-5-6-7-9-4M160 61c0-5 6-7 9-4M180 70v-6c0-4-4-5-6-3M180 64c0-4 4-5 6-3"/>',
  engines: '<path class="f" d="M40 52h70l8 12H34z"/><circle cx="48" cy="64" r="6.500"/><circle cx="108" cy="64" r="6.500"/><rect class="f" x="58" y="36" width="32" height="16" rx="2"/><path d="M68 36v-5h12v5M90 43h9M99 39v8M112 52l40-38h16M16 71h172"/><path d="M124 70l2.500-8 2.500 8 2.500-10 2.500 10 2.500-7 2.500 7 2.500-9 2.500 9"/><path class="f" d="M162 40h20l5 6v24h-25z"/><path d="M168 40v-6h9v6M167 52l15 13M182 52l-15 13"/>',
  bikes: '<circle cx="48" cy="52" r="17"/><circle cx="128" cy="52" r="17"/><path class="f" d="M48 52L74 26 84 52z"/><path d="M74 26h42L84 52M116 26l12 26M68 21h12M74 26v-5M116 26l-3-8h11"/><circle cx="84" cy="52" r="4.500"/><path d="M84 52l6 8M48 52v.5M128 52v.5M48 35v34M31 52h34M128 35v34M111 52h34"/><path d="M166 20v48M158 68h16M159 20h14M166 32h9l4 6"/><path d="M16 70h172"/>',
  motorcycles: '<circle cx="44" cy="54" r="15"/><circle cx="142" cy="54" r="15"/><circle cx="44" cy="54" r="5"/><circle cx="142" cy="54" r="5"/><path class="f" d="M62 40h24l8-10h22l8 10-10 16H76z"/><path d="M44 54l18-14M62 40l-14-6h-12M124 40l18 14M124 40l-6-18h-10M118 22l8-2"/><circle class="f" cx="130" cy="30" r="4.500"/><path d="M70 60h44l8-4M88 46h16"/><path d="M16 70h172"/><path d="M168 24h16M172 18h8M176 12v18"/>',
  logic: '<path class="f" d="M40 22h18a18 18 0 0 1 0 36H40z"/><path d="M24 31h16M24 49h16M76 40h14"/><path class="f" d="M106 22c8 8 8 28 0 36c18 0 30-8 36-18c-6-10-18-18-36-18z"/><path d="M94 31h17M94 49h17M142 40h8"/><circle cx="154" cy="40" r="4"/><path d="M158 40h8"/><path d="M172 18h22v44h-22zM172 29h22M172 40h22M172 51h22M183 18v44"/><circle class="f" cx="188.500" cy="56.500" r="2.500"/>',
  electronics: '<rect class="f" x="30" y="8" width="36" height="64" rx="6"/><path d="M43 14h10M38 22l11 13-7 8 13 16M44 66h8"/><rect class="f" x="94" y="28" width="28" height="28" rx="2"/><path d="M101 28v-7M108 28v-7M115 28v-7M101 56v7M108 56v7M115 56v7M94 35h-7M94 42h-7M94 49h-7M122 35h7M122 42h7M122 49h7"/><circle cx="108" cy="42" r="5"/><g transform="rotate(32 160 42)"><rect class="f" x="138" y="38" width="28" height="8" rx="3"/><path d="M166 40.500h12l7 1.500-7 1.500h-12"/></g><path d="M178 60c2-3-2-4 0-7M184 62c2-3-2-4 0-7"/>',
  aviation: '<path class="f" d="M28 46c10-8 30-11 60-11h48c15 0 26 6 28 11-2 5-13 9-28 9H70c-20 0-36-2-42-9z"/><path d="M36 43l-9-21h12l16 15M94 48L80 68h13l24-20M148 38l10 6"/><circle cx="104" cy="42" r="1.500"/><circle cx="114" cy="42" r="1.500"/><circle cx="124" cy="42" r="1.500"/><circle cx="134" cy="42" r="1.500"/><path d="M150 18a6 6 0 0 1 11-2 5 5 0 0 1 8 6h-21a4 4 0 0 1 2-4zM58 14a5 5 0 0 1 9-2 4 4 0 0 1 6 5H56a3 3 0 0 1 2-3z"/><path d="M16 74h20M48 74h20M80 74h20M112 74h20M144 74h20M176 74h12"/>',
  field: '<path d="M16 70h172"/><path class="f" d="M28 62V30h58l22 15v17h-8a8 8 0 0 0-16 0H56a8 8 0 0 0-16 0z"/><path d="M86 30v15h22M32 24h52M32 19h52M40 19v5M52 19v5M64 19v5M76 19v5"/><circle cx="48" cy="62" r="6"/><circle cx="92" cy="62" r="6"/><rect class="f" x="130" y="44" width="46" height="26" rx="3"/><path d="M130 53h46M148 53v5h10v-5M142 44v-7h22v7"/><path d="M122 70l6-22h0"/>'
};
function thHas(id) { return typeof id === 'string' && Object.prototype.hasOwnProperty.call(TH_ART, id); }
// The banner drawing of a shop, or nothing for a shop without one.
function thArt(id) {
  return thHas(id) ? '<svg class="th-art" viewBox="0 0 200 80" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">' + TH_ART[id] + '</svg>' : '';
}
// The shop a set of jobs belongs to; the player's own shop wins where a set sits in two.
function thShopOfSet(setId) {
  var shops = [], mine = shellShop();
  if (typeof setId !== 'string' || !setId) return '';
  sigSets().forEach(function (s) { if (s && s.id === setId) shops = shellSetShops(s); });
  if (!shops.length) return '';
  return shops.indexOf(mine) >= 0 ? mine : shops[0];
}
// The shop whose look the current screen takes ('' for none).
function thShopFor() {
  var sc = String(app.screen || ''), g = null, id = '';
  if (sc.indexOf('shop-') === 0) id = sc.slice(5);
  // The Academy belongs to no shop: #jobs-academy is another address of #academy (src/ext/tutor.js) and takes no look.
  else if (sc.indexOf('jobs-') === 0) id = typeof ACAD_SET === 'string' && sc.slice(5) === ACAD_SET ? '' : thShopOfSet(sc.slice(5));
  else if (sc === 'sigplay' || sc === 'treeplay') {
    g = sc === 'sigplay' ? app.sig : app.tree;
    if (g && g.src && g.src.kind === 'job' && g.src.set !== ACAD_SET) id = thShopOfSet(g.src.set);
    else if (g && g.src && typeof g.src.shop === 'string') id = g.src.shop;   // a shop's daily or walk-in (src/ext/workshop.js)
  } else if (sc === 'work' || sc === 'home') id = shellShop();
  return shellShopOf(id) ? id : '';
}
// The panels open in what was just drawn, by their close act (a panel kept in the markup while closed is `hidden`).
function thOpenPanels(html) {
  var out = [], re = /<[a-z]+\b[^>]*\bdata-dismissible="([^"]*)"[^>]*>/g, m;
  while ((m = re.exec(html))) if (!/\shidden(\s|=|>)/.test(m[0])) out.push(m[1]);
  return out;
}
var thLast = { screen: '', panels: [] };
AFTER_RENDER.push(function () {
  var id = thShopFor(), cls = '';
  if (id) cls += ' th th-' + id;
  var panels = thOpenPanels(String($app.innerHTML || ''));
  if (app.screen !== thLast.screen) cls += ' th-enter';
  else if (panels.some(function (p) { return thLast.panels.indexOf(p) < 0; })) cls += ' th-pop';
  thLast = { screen: app.screen, panels: panels };
  if (cls) $app.className += cls;
});
