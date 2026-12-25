/* Put Kaput on the home screen (2026-12-23): a game with an icon beside the other apps is one a player comes back to.

   Only where it can work: the public page opened in a browser of its own. Never inside another page (the claude.ai
   artifact runs in a frame), and never once it already runs from the home screen. Where the browser offers its own
   install prompt (Chrome, Edge) the button opens it; elsewhere (an iPhone) a sheet says where the browser keeps it.
   The build writes the manifest and the icons beside the public page (build.js). Nothing is saved. */
var instEvt = null;
try {
  window.addEventListener('beforeinstallprompt', function (e) { try { e.preventDefault(); } catch (x) { /* older browsers */ } instEvt = e; });
  window.addEventListener('appinstalled', function () { instEvt = null; });
} catch (e) { /* no window events here */ }
function instCan() {
  try {
    if (window.top !== window.self) return false;
    if (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches) return false;
    if (navigator.standalone) return false;
    return /^https?:$/.test(String(location.protocol));
  } catch (e) { return false; }
}
// The line on the Today sheet.
function instRow() {
  return instCan() ? '<p class="inst-row"><button class="link" data-act="inst-open">Put Kaput on your home screen</button></p>' : '';
}
function instHTML() {
  return '<p>Kaput then opens like an app, full screen, from its own icon.</p><dl class="inst-how"><div><dt>iPhone or iPad</dt><dd>In Safari, tap Share, then Add to Home Screen.</dd></div>' +
    '<div><dt>Android</dt><dd>Open the browser’s menu, then Add to Home screen or Install app.</dd></div><div><dt>Computer</dt><dd>In Chrome or Edge, use the install button at the end of the address bar.</dd></div></dl>' +
    '<p class="muted">On an iPhone or iPad the icon starts with no progress. Copy your progress code in Settings first, then restore it there.</p>';
}
// A second tap right after the browser's own prompt was asked for (a double tap, before the prompt covers the page)
// does nothing: it must not open the how-to sheet behind that prompt.
var instAsked = 0;
ACT['inst-open'] = function () {
  if (instAsked && Date.now() - instAsked >= 0 && Date.now() - instAsked < 1000) return;
  if (instEvt && typeof instEvt.prompt === 'function') { var e = instEvt; instEvt = null; try { e.prompt(); instAsked = Date.now(); return; } catch (x) { /* fall through to the words */ } }
  app.plDay = 'inst'; render();
};