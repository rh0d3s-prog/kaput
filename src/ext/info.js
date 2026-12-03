/* info: a screen's introduction, out of the way. A screen that opens with a header and a paragraph of explanation
   (class "lede") keeps a short one where it is. A long one (over INFO_MAX letters) moves behind a small "i" beside
   the title: the paragraph stays in the markup, hidden, and the button opens it in a popup (fitSheet: its x, a click
   outside and Escape close it). So every screen starts with its controls, and the explanation is one press away.
   No screen has to do anything: this reads what was drawn (AFTER_RENDER). */
var INFO_MAX = 80;
function infoText(html) { return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); }
ACT['lede-open'] = function () { app.ledeOpen = app.screen; render(); };
ACT['lede-close'] = function () { if (app.ledeOpen) { app.ledeOpen = ''; render(); } };
AFTER_RENDER.push(function () {
  if (app.ledeOpen && app.ledeOpen !== app.screen) app.ledeOpen = '';
  if (app.screen === 'sigplay' || app.screen === 'treeplay' || app.screen === 'start') return;
  var h = String($app.innerHTML || ''), m = /<header class="section[^"]*">[\s\S]*?<\/header>/.exec(h);
  if (!m) return;
  var head = m[0], l = /<p class="(lede[^"]*)">([\s\S]*?)<\/p>/.exec(head), t = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(head);
  if (!l || !t || infoText(l[2]).length <= INFO_MAX) return;
  var out = head.replace(l[0], function () { return '<p hidden class="' + l[1] + '">' + l[2] + '</p>'; })
    .replace('</h1>', function () { return '</h1><button class="info-btn" data-act="lede-open" aria-haspopup="dialog" aria-label="About this screen" title="About this screen">i</button>'; });
  h = h.replace(head, function () { return out; });
  if (app.ledeOpen) h += fitSheet('lede-close', esc(infoText(t[1])), '<p>' + l[2] + '</p>', 'lede-sheet');
  $app.innerHTML = h;
});
