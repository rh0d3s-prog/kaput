/* Monkey test: presses random buttons and types hostile text for a few thousand steps, on several seeds.
   It finds crashes and broken markup in whatever screens exist, including ones added later by src/ext/ modules.
   A failure prints the seed and the last actions, so it can be replayed: node test/smoke-monkey.js <seed> */
'use strict';
const { boot } = require('./harness.js');
const HOSTILE = ['<img src=x onerror=1>', '"><b>bold</b>', "O'Brien & Sons", '</script><script>', '   ', 'a'.repeat(300), '‮reversed', '{{7*7}}', '&amp;lt;'];
const SKINS = ['electric', 'plumbing', 'network', 'process', 'nonsense'];

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const unesc = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function controls(html) {
  const acts = [], ids = [];
  const re = /<(?:button|g|a)\b([^>]*\bdata-act="([^"]+)"[^>]*)>/g;
  let m;
  while ((m = re.exec(html))) {
    if (/\sdisabled(\s|>|$)/.test(m[1] + ' ')) continue;
    const attrs = {}, ra = /\bdata-([a-z0-9-]+)="([^"]*)"/g;
    let a;
    while ((a = ra.exec(m[1]))) if (a[1] !== 'act') attrs[a[1]] = unesc(a[2]);
    acts.push({ act: m[2], attrs });
  }
  const ri = /<(input|select|textarea)\b[^>]*\bid="([^"]+)"[^>]*>/g;
  while ((m = ri.exec(html))) ids.push({ tag: m[1], id: m[2], checkbox: /type="checkbox"/.test(m[0]) });
  const rf = /<form\b[^>]*\bid="([^"]+)"/g, forms = [];
  while ((m = rf.exec(html))) forms.push(m[1]);
  return { acts, ids, forms };
}

function run(seed, steps) {
  const R = rng(seed), T = boot(), trail = [];
  const pick = arr => arr[Math.floor(R() * arr.length)];
  for (let step = 0; step < steps; step++) {
    const c = controls(T.html());
    let what;
    try {
      const roll = R();
      if (roll < 0.06 && c.ids.length) {
        const f = pick(c.ids), text = pick(HOSTILE);
        what = 'type ' + f.id;
        if (f.checkbox) T.change(f.id, { checked: R() < 0.5 });
        else if (f.tag === 'select') T.change(f.id, { value: pick(SKINS) });
        else { T.sandbox.document.getElementById(f.id).value = text; T.input(f.id, text); }
      } else if (roll < 0.08 && c.forms.length) {
        const f = pick(c.forms);
        what = 'submit ' + f;
        T.submit(f);
      } else if (roll < 0.1) {
        what = 'hash';
        T.hash(pick(['#home', '#academy', '#guide', '#rules', '#settings', '#record', '#service', '#sprint', '#sigplay', '#treeplay', '#manual', '#service-guide', '#start', '#learn', '#work', '#make', '#remix', '#you', '#trades', '#jobs-basics', '#jobs-garage', '#jobs-field', '#jobs-car', '#garage-daily', '#svc-rated', '#svc-rush', '#write', '#achievements', '#casebook', '#play', '#nope', '']));
      } else if (c.acts.length) {
        const a = pick(c.acts);
        what = a.act + ' ' + JSON.stringify(a.attrs);
        T.click(a.act, a.attrs);
      } else { what = 'home (nothing to press)'; T.hash('#home'); }
      trail.push(what);
      if (trail.length > 12) trail.shift();
      const h = T.html();
      if (!h || h.length < 100) throw new Error('screen went blank');
      if (/<img src=x|<b>bold<\/b>|<script>/.test(h)) throw new Error('unescaped text reached the page');
      if (/undefined|NaN|\[object/.test(h.replace(/value="[^"]*"/g, ''))) throw new Error('undefined/NaN/[object in markup: ' + (/(.{0,50}(undefined|NaN|\[object).{0,50})/.exec(h) || [])[1]);
      if (step % 40 === 0) T.sane('seed ' + seed + ' step ' + step);
    } catch (e) {
      T.expect(false, 'seed ' + seed + ' step ' + step + ' (' + what + '): ' + (e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : e) + '\n    trail: ' + trail.join(' > '));
      return T;
    }
  }
  T.expect(true, 'seed ' + seed + ' survived');
  return T;
}

const only = process.argv[2] ? [Number(process.argv[2])] : [11, 2026, 77777, 424242];
let last = null;
for (const seed of only) last = run(seed, 2500);
last.done('monkey');
