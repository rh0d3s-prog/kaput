/* whys: the "So what was it?" question for written jobs. After a fix the customer asks how the fault caused what they
   noticed, and the player picks an answer (src/ext/framing.js). Each file in src/whys/ calls
     KaputWhys.add({ jobId: { part, q, yes, no: [[answer, why it is wrong], ...] } })
   part is the name of the part at fault, exactly as on the board. q, yes and the rest are plain text, written the way
   a person in that trade would say it to a customer. docs/why-answers.md has the rules; test/test-whys.js checks them.
   Runs in the browser and in Node. */
(function (root) {
  'use strict';
  var ALL = {};
  function own(id) { return Object.prototype.hasOwnProperty.call(ALL, id); }
  function add(set) {
    Object.keys(set).forEach(function (id) {
      if (own(id)) throw new Error('why answers for ' + id + ' added twice');
      ALL[id] = set[id];
    });
  }
  function get(id) { return own(id) ? ALL[id] : null; }
  function ids() { return Object.keys(ALL); }
  var api = { add: add, get: get, ids: ids };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KaputWhys = api;
})(typeof window !== 'undefined' ? window : globalThis);
