/* ui-boot: runs last, after every core file and every src/ext/*.js has registered its screens and actions. */
var started = false;
function start() {
  if (started) return;
  started = true;
  var s = location.hash.replace('#', '');
  app.screen = hasScreen(s) ? s : 'home';
  render();
}
(function boot() {
  var hot = null;
  try { hot = window.claude && window.claude.hot; } catch (e) { hot = null; }
  try {
    if (hot && typeof hot.ready === 'function') {
      hot.ready(start);
      setTimeout(start, 1500);   // never leave the page blank if the viewer does not answer
    } else start();
  } catch (e) { start(); }
})();
