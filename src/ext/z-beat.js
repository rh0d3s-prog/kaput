/* The held beat, part two (v99): every bench action runs behind the gate of src/ext/svc-impact.js, so the sounds,
   the buzz and the toast of a fix wait for the veil to lift. Loaded after signal.js and tree.js, which define the
   actions. An action that starts no hold empties the line as it returns. */
Object.keys(ACT).forEach(function (k) {
  if (!/^(sig|tree)-/.test(k) || typeof ACT[k] !== 'function') return;
  var f = ACT[k];
  ACT[k] = function () {
    fxbGate++;
    try { return f.apply(this, arguments); } finally { fxbGate--; fxbFlush(); }
  };
});