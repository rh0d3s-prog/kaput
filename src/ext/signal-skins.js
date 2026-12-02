/* signal-skins: the labels for kinds of system that only the signal engine has (the words themselves live in
   KS.SKIN_WORDS in src/signal.js). A trade adds its label here and its look as .skin-<name> in signal.css. */
(function () {
  var LABELS = { car: 'Car', aircraft: 'Aircraft', phone: 'Phone', kitchen: 'Kitchen', hvac: 'Heating and cooling', clinic: 'Clinic', garden: 'Garden', bike: 'Bike', text: 'Text' };
  Object.keys(LABELS).forEach(function (name) {
    if (KS.SKIN_WORDS && Object.prototype.hasOwnProperty.call(KS.SKIN_WORDS, name) && !Object.prototype.hasOwnProperty.call(SKIN_LABEL, name)) SKIN_LABEL[name] = LABELS[name];
  });
})();
