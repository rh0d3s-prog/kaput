/* debug-handle: what the browser tools (bot.js, monkey.js, sweep.js) need from inside the game. The game is one closure,
   so copy this file to src/ext/zz-debug.js IN A SCRATCH COPY of the checkout, never in the worktree itself, and build
   there. It must not reach a commit or a release. */
window.__dbg = { app: app, render: render, KS: KS, ACT: ACT, SC: window.KaputSignalContent, shpBuild: shpBuild, shpCheck: shpCheck,
  P: SHP_PARTS, genDress: genDress, sigStart: sigStart, go: go, SCREENS: SCREENS, runStart: runStart, runLive: runLive,
  pjStart: pjStart, pjCur: pjCur, KPJ: KPJ, treeStart: treeStart };
