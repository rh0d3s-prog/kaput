/* The Garage daily's and the shop daily's buttons pick up a kept try (rsDayResume, src/ext/svc-resume.js). Here, not
   there, because files load by name and workshop.js (the shop daily's button) comes after svc-resume.js. */
(function () {
  var car = ACT['gd-play'], shop = ACT['shp-day'];
  ACT['gd-play'] = function (el) {
    var key = el && el.getAttribute ? el.getAttribute('data-key') : '', d = key && key === todayKey() ? gdCache[key] : null;
    // A past day played for practice is noted. If the clock was ahead then, that car's own day gets no real try.
    try {
      var seen = typeof save.x.gseen === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(save.x.gseen) ? save.x.gseen : '', now = todayKey();
      if (key && /^\d{4}-\d{2}-\d{2}$/.test(key) && gdCache[key] && !gdCache[key].none && key < now && key > seen) { save.x.gseen = key; persist(); }
      else if (d && key === now && seen >= now && seen <= gdShift(now, 8) && !sigDayStarted('gdaily', key) && !gdData().days[key]) {
        if (!save.x.dstart || typeof save.x.dstart !== 'object' || Array.isArray(save.x.dstart)) save.x.dstart = {};
        save.x.dstart.gdaily = key; persist();
      }
    } catch (x) { /* the car still opens */ }
    if (d && rsDayLive('gdaily', key)) { go('sigplay'); return; }   // the try (or its comeback) still on the bench
    if (d && !d.none && d.rig && rsDayResume('gdaily', key, d.rig, { kind: 'gdaily', key: key, practice: false })) return;
    car(el);
  };
  ACT['shp-day'] = function (el) {
    var s = shpShop(el && el.getAttribute ? el.getAttribute('data-shop') : ''), key = todayKey(), gate = s && s !== 'auto' ? 'shpday-' + s : '';
    if (gate && rsDayLive(gate, key)) { go('sigplay'); return; }   // the try still on the bench: back to it
    if (gate && rsDayCan(gate, key)) {
      var d = null;
      try { d = shpDay(s, key); } catch (x) { d = null; }
      if (d && !d.none && d.rig && rsDayResume(gate, key, d.rig, { kind: 'shpday', shop: s, key: key, practice: false })) return;
    }
    shop(el);
  };
})();
