// made-up-jobs: what the generators write. Build first, then:
// node tools/made-up-jobs.js <checkout folder> shops [out.json]   100 jobs a shop: how many cannot be built, how many have
//   two parts of one name, the longest story, and one story to read aloud
// node tools/made-up-jobs.js <checkout folder> boards   generated boards (daily, random, inspections) before and after
//   genDress: same parts, fault and par or it prints BAD; also lists names that needed a number
if (process.argv[3] === 'boards') boards(); else shops(process.argv[4]);
function shops(out){
const fs=require('fs');const T=require(process.argv[2]+'/test/harness.js').boot({ext:'window.__x={b:shpBuild,c:shpCheck,P:SHP_PARTS};'});const x=T.sandbox.__x,o={};
for(const s in x.P){const q=o[s]={n:0,none:0,dup:0,max:0,say:''};for(let i=0;i<25;i++)for(const z of [2,3,4,'c']){const d=z==='c'?x.c(s,'w'+i):x.b(s,'w'+i,z);q.n++;if(d.none){q.none++;continue}const P=d.rig.parts;if(new Set(P.map(p=>p.n)).size!==P.length)q.dup++;q.max=Math.max(q.max,d.rig.story.length);if(z===3&&(!q.say||d.rig.story.length<q.say.length))q.say=d.rig.story}}
if(out)fs.writeFileSync(out,JSON.stringify(o));console.log(Object.keys(o).map(s=>s+' '+o[s].none+' '+o[s].dup+' '+o[s].max+' '+o[s].say).join('\n'));

}
function boards(){
const T=require(process.argv[2]+'/test/harness.js').boot({ext:'window.__x={g:genDress,KS:KS,say:function(C){return window.KaputBlocks.draftStory(C,{fresh:true})}};'});const {g,KS,say}=T.sandbox.__x;
let bad=0,num=new Set(),long=0;const same=r=>JSON.stringify(r.parts.map(p=>{const q=Object.assign({},p);delete q.n;return q}));
for(const lv of [0,1,2,3])for(let s=1;s<=(lv===3?15:60);s++)for(const insp of lv===3?[0]:[0,1]){if(insp&&s>12)continue;const a=KS.generate2(s*7717,lv,lv===3?{nest:true}:insp?{inspect:true}:{}),b=g(a),va=KS.validate(a,200000),vb=KS.validate(b,200000);const n=b.parts.map(p=>p.n);
if(!vb.ok||va.par!==vb.par||same(a)!==same(b)||new Set(n).size!==n.length){bad++;console.log('BAD',lv,s,vb.errors,va.par,vb.par)}n.forEach(x=>{if(x.length>16)long++;if(/ (\d+|[A-Z])$/.test(x))num.add(x)});if(s<4)console.log(lv,b.title,'|',say(vb.C),'|',n.join(', '),'|',(b.modules[0]||{}).line)}
console.log({bad,long,num:[...num]});

}
