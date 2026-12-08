/* fit-check: paste into the browser console on the built page (dist/kaput.local.html) at each viewport you care
   about (phone 360x640 and 390x844, desktop 1280x720 and 1440x900). It visits each section and prints how tall the
   page is against the window: over > 0 means that screen scrolls by that many pixels. Changes only the #hash.
   Set window.FIT_ROUTES to a list of hashes first to measure only those. Besides plain hashes it knows:
     'play'    opens Academy lesson 3 and measures the live job
   Each row also notes the tallest inner scroller (a region with its own scroll bar), as 'inner'. */
(async function () {
  var routes = window.FIT_ROUTES || ['start', 'home', 'learn', 'work', 'make', 'you', 'trades', 'jobs-garage', 'jobs-field', 'jobs-car', 'garage-daily',
    'service', 'service-guide', 'academy', 'rules', 'guide', 'primers', 'write', 'remix', 'achievements', 'settings', 'record', 'svc-rated', 'sprint', 'week', 'myshop', 'training', 'full-cooking', 'proj-motorcycles', 'project', 'play'];
  var out = [], wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms || 80); }); };
  function inner() {
    var worst = 0;
    Array.prototype.forEach.call(document.querySelectorAll('#app *'), function (el) {
      var cs = getComputedStyle(el);
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) worst = Math.max(worst, el.scrollHeight - el.clientHeight);
    });
    return worst;
  }
  function measure(name) {
    var h = document.documentElement.scrollHeight, v = window.innerHeight;
    out.push({ screen: name, height: h, window: v, over: Math.max(0, h - v), inner: inner(), hscroll: document.documentElement.scrollWidth > window.innerWidth ? 1 : 0 });
  }
  function q(sel) { return document.querySelector(sel); }
  for (var i = 0; i < routes.length; i++) {
    var r = routes[i];
    if (r === 'play') {
      location.hash = 'academy'; await wait();
      var b = q('[data-act="acad-lesson"][data-i="2"]'); if (b) b.click(); await wait(); measure('play'); continue;
    }
    location.hash = r; await wait();
    var tabs = document.querySelectorAll('[data-act="shell-sub"]');
    if (!tabs.length) { measure(r); continue; }
    for (var j = 0; j < tabs.length; j++) {
      document.querySelectorAll('[data-act="shell-sub"]')[j].click(); await wait();
      measure(r + '/' + document.querySelectorAll('[data-act="shell-sub"]')[j].textContent);
    }
  }
  location.hash = 'home';
  console.table(out);
  return out;
})();
