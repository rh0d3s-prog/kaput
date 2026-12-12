// monkey: presses what a player can press, looks after every press
window.rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
window.ERR={};window.SEEN={};
window.monkey=async(W,start,steps,seed,ms)=>{const R=rng(seed),D=W.document,t0=performance.now();W.onerror=(m,u,l)=>{ERR[m+' @'+l]=(ERR[m+' @'+l]||0)+1};W.HTMLAnchorElement.prototype.click=function(){};W.confirm=()=>false;W.open=()=>null;
 start();let last='start',n=0;for(;n<steps&&performance.now()-t0<ms;n++){const scr=W.__dbg.app.screen;SEEN[scr]=(SEEN[scr]||0)+1;look(W,scr+'/'+last);
  const all=[...D.querySelectorAll('[data-act]')].filter(e=>{if(e.disabled||e.closest('[inert]'))return 0;const r=e.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>W.innerHeight)return 0;const a=e.getAttribute('data-act');return !/leave|^go$|logo|back$|shell-tab|export|share|copy|publish|reset|clear|delete|import|snd|th-|download|giveup|walk|opening/.test(a)});
  if(!all.length){start();last='restart';continue}
  const e=all[R()*all.length|0];last=e.getAttribute('data-act');try{e.dispatchEvent(new W.MouseEvent('click',{bubbles:true,cancelable:true,view:W}))}catch(x){ERR[last+' '+x.message]=(ERR[last+' '+x.message]||0)+1}
  if(n%25===24)await zz(5);if(W.__dbg.app.screen!==scr&&R()<.35){start();last='restart'}}
 return n};
