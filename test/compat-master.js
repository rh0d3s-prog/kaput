/* Compat for the Master class engine change (src/run.js): every authored full job plays the same on the old engine
   and the new one. Not run by test/run.js. Usage: node test/compat-master.js <old run.js>
   Compares validate (par, parQ, parMoney, blind, nodes, per-case best and asap), the master's timeline in every case,
   and random games step by step (legal actions, readings, H, money, result). */
'use strict';
const path = require('path'), fs = require('fs');
const oldPath = path.resolve(process.argv[2] || '');
if (!fs.existsSync(oldPath)) { console.log('usage: node test/compat-master.js <old run.js>'); process.exit(2); }
const NEW = require('../src/run.js');
const OLD = require(oldPath);
const dir = path.join(__dirname, '..', 'src', 'runs');
fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort().forEach(f => require(path.join(dir, f)));
let diffs = 0, jobs = 0, games = 0, steps = 0;
function same(a, b, what) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) { diffs++; if (diffs <= 20) console.log('  DIFF ' + what + '\n    old ' + x.slice(0, 300) + '\n    new ' + y.slice(0, 300)); } }
function rnd(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
for (const j of NEW.jobs()) {
  if (j.C.mc) continue;
  jobs++;
  const vo = OLD.validate(j.spec), vn = NEW.validate(j.spec);
  same([vo.ok, vo.errors, vo.par, vo.parQ, vo.parMoney, vo.blind, vo.nodes, vo.cases], [vn.ok, vn.errors, vn.par, vn.parQ, vn.parMoney, vn.blind, vn.nodes, vn.cases], j.id + ' validate');
  const Co = OLD.compile(j.spec).C, Cn = NEW.compile(j.spec).C;
  for (let h = 0; h < Cn.cases.length; h++) {
    const a = OLD.master(Co, h), b = NEW.master(Cn, h);
    same([a.log, OLD.result(a)], [b.log, NEW.result(b)], j.id + ' master case ' + h);
  }
  const r = rnd(jobs * 7919);
  for (let g = 0; g < 40; g++) {
    const h = Math.floor(r() * Cn.cases.length), Go = OLD.newGame(Co, h), Gn = NEW.newGame(Cn, h);
    games++;
    let guard = 0;
    while (!Gn.over && guard++ < 200) {
      const ao = OLD.actions(Go, false), an = NEW.actions(Gn, false);
      same(ao, an, j.id + ' actions g' + g + ' t' + Gn.t);
      if (!an.length) break;
      const pick = an[Math.floor(r() * an.length)];
      const ro = OLD.act(Go, pick), rn = NEW.act(Gn, pick);
      steps++;
      same([ro, Go.H, Go.money, Go.t, Go.seen], [rn, Gn.H, Gn.money, Gn.t, Gn.seen], j.id + ' act g' + g);
      const uo = OLD.actions(Go, true), un = NEW.actions(Gn, true);
      same(uo, un, j.id + ' useful g' + g);
    }
    same(OLD.result(Go), NEW.result(Gn), j.id + ' result g' + g);
  }
}
console.log('compat-master: ' + jobs + ' jobs, ' + games + ' random games, ' + steps + ' actions: ' + (diffs ? diffs + ' differences' : 'no difference'));
process.exit(diffs ? 1 : 0);
