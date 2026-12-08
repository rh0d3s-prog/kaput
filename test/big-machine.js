/* A machine as large as the levels engine allows (src/levels.js: 16 boards, 4 levels), for the tests that share
   whole machines with players (smoke-players-hub.js). Built by hand so its size does not depend on authored content:
   levels of 1, 3, 6 and 6 boards. Each inner board feeds its units through a regulator and joins what they put out;
   each innermost board is a fuller unit of eleven parts. Every name is unique in the machine and at most 16
   characters, as Write a scenario asks. bigMachine(fault) returns a valid tree, or throws. */
'use strict';
const L = require('../src/levels.js');

const KIDS = [[1, 2, 3], [4, 5], [6, 7], [8, 9], [10], [11], [12], [13], [14], [15], [], [], [], [], [], []];
const NAMES = ['Plant', 'North wing', 'South wing', 'East wing', 'Pump hall', 'Boiler hall', 'Fan hall', 'Chiller hall', 'Press hall', 'Mill hall',
  'Pump set', 'Boiler set', 'Fan set', 'Chiller set', 'Press set', 'Mill set'];
const TAG = ['Main', 'North', 'South', 'East', 'Pump', 'Boiler', 'Fan', 'Chill', 'Press', 'Mill', 'Pump2', 'Boil2', 'Fan2', 'Chill2', 'Press2', 'Mill2'];

function bigMachine(fault) {
  const boards = [];
  KIDS.forEach((kids, b) => {
    const w = TAG[b], parts = [];
    if (b === 0) {
      parts.push({ t: 'supply', x: 0, y: 1, n: 'Mains', i: [] });
      parts.push({ t: 'switch', x: 1, y: 1, n: 'Main switch', i: [0], on: 1 });
      parts.push({ t: 'load', x: 2, y: 4, n: 'Mains lamp', i: [1] });
    } else {
      parts.push({ t: 'in', x: 0, y: 1, n: w + ' feed', i: [], k: 0 });
      parts.push({ t: 'regulator', x: 1, y: 1, n: w + ' supply', i: [0] });
    }
    const feed = 1, ends = [];
    kids.forEach((c, ci) => {
      const box = parts.length;
      parts.push({ t: 'box', x: 2, y: ci, n: NAMES[c], i: [feed], b: c });
      parts.push({ t: 'port', x: 3, y: ci, n: TAG[c] + ' out', i: [box], k: 0 });
      parts.push({ t: 'wire', x: 4, y: ci, n: TAG[c] + ' line', i: [box + 1] });
      ends.push(parts.length - 1);
    });
    if (!kids.length) {
      parts.push({ t: 'fuse', x: 2, y: 1, n: w + ' fuse', i: [feed] });
      parts.push({ t: 'buffer', x: 3, y: 1, n: w + ' relay', i: [2] });
      parts.push({ t: 'wire', x: 4, y: 1, n: w + ' lead', i: [3] });
      parts.push({ t: 'load', x: 4, y: 2, n: w + ' lamp', i: [3] });
      parts.push({ t: 'fuse', x: 2, y: 3, n: w + ' aux fuse', i: [feed] });
      parts.push({ t: 'buffer', x: 3, y: 3, n: w + ' contactor', i: [6] });
      ['motor', 'heater', 'gauge'].forEach((s, k) => parts.push({ t: 'load', x: 4 + (k > 1 ? 1 : 0), y: 3 + (k % 2), n: w + ' ' + s, i: [7] }));
      parts.push({ t: 'wire', x: 5, y: 1, n: w + ' tail', i: [4] });
      ends.push(11);
    }
    if (b === 0) ends.forEach((e, k) => parts.push({ t: 'load', x: 5, y: k, n: TAG[KIDS[0][k]] + ' light', i: [e] }));
    const board = { id: 'B' + b, name: NAMES[b], line: NAMES[b] + ', and what it runs.', parts };
    if (b > 0) board.outs = [ends.length > 1 ? (parts.push({ t: 'and', x: 5, y: 1, n: w + ' join', i: ends.slice(0, 2) }), parts.length - 1) : ends[0]];
    boards.push(board);
  });
  const tree = { v: 3, title: 'The whole plant is down', story: 'Half the plant lights are out after a storm. The mains lamp is on.', author: 'test', skin: 'electric', fault: fault || [15, 3, 'dead'], boards };
  const v = L.validate(tree, 400000);
  if (!v || !v.ok) throw new Error('bigMachine does not hold together: ' + JSON.stringify(v && (v.errors || v.why || v)).slice(0, 400));
  return tree;
}
module.exports = { bigMachine };
