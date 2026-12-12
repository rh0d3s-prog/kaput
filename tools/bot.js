// bot: plays written jobs at par through the game's own actions, with a look at each state
window.el=o=>({getAttribute:k=>{const v=o[k.replace('data-','')];return v===undefined?null:String(v)},closest:()=>null,classList:{contains:()=>false}});
window.AUDTXT=async W=>{W.AUDIT_TEXT_ONLY=true;W.eval(await(await fetch('/t/ui-audit.js')).text())};
window.ISS={};window.iss=(k,tag)=>{(ISS[k]=ISS[k]||[]).push(tag)};
window.look=(W,tag)=>{add(tag,W.LENS());if(W.auditText)W.auditText(W.document.getElementById('app')).forEach(t=>iss('text '+t,tag));const D=W.document;
 D.querySelectorAll('[data-dismissible]').forEach(p=>{const r=p.getBoundingClientRect();if(r.width&&(r.left<-1||r.right>W.innerWidth+1||r.top<-1||r.bottom>W.innerHeight+1))iss('panel out '+p.getAttribute('data-dismissible'),tag)})};
window.playJob=(W,set,job,every)=>{const g0=W.__dbg,A=g0.ACT,app=g0.app,S=W.KaputSignal,t=set.id+'/'+job.id;
 A['sig-job'](el({set:set.id,id:job.id}));look(W,t+' brief');A['sig-drawer-close'](el({}));const g=app.sig;if(!g){iss('no game',t);return}
 look(W,t+' bench');const v=S.validate(job.rig,200000),c=S.culprit(v.C);
 for(const a of v.line){if('p' in a&&(a.k==='meter'||a.k==='scope')){if(g.sel!=='p'+a.p)A['sig-sel'](el({s:'p'+a.p}));look(W,t+' part');A['sig-'+a.k](el({}))}else if(a.k==='flip'||a.k==='open'||a.k==='sense'){const s=a.p!==undefined?'p'+a.p:'m'+a.m;if(g.sel!==s)A['sig-sel'](el({s}));A['sig-'+a.k](el({sense:a.s}))}else iss('other step '+a.k,t)}
 if(!c||c.p<0){A['sig-signoff'](el({}));look(W,t+' signing');A['sig-signoff-yes'](el({}));look(W,t+' result');if(!g.G.solved)iss('not solved '+g.G.verdict,t);return}if(W.KaputSignal.nextOpen)0;
 if(g.sel!=='p'+c.p)A['sig-sel'](el({s:'p'+c.p}));look(W,t+' found');A['sig-fix'](el({}));if(A['sig-mode'])A['sig-mode'](el({mode:c.mode}));look(W,t+' fixing');A['sig-fix-yes'](el({}));look(W,t+' result');
 if(!g.G.solved)iss('not solved '+g.G.verdict,t)};

