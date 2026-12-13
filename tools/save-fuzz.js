// save-fuzz: breaks every saved field 11 ways and opens the main screens on it; nothing may throw, go blank or print
// undefined or NaN. Build first, then: node tools/save-fuzz.js <checkout folder>   (about two minutes)
const path=require('path');const wt=process.argv[2];const {boot}=require(path.join(wt,'test','harness.js'));
const T=boot();['auto','hvac'].forEach(s=>{T.hash('#shop-'+s)});
const keys=()=>Object.keys(T.store);
console.log('keys',keys().join(),'len',(T.store['kaput.v1']||'').length);
const base=JSON.parse(T.store['kaput.v1']||'{}');const x=base.x||{};console.log('x',Object.keys(x).join());
const vals=[null,0,-1,'x','<b>',[],{},[null],{a:null},true,1e12];let bad={},n=0;
const screens=['home','learn','you','myshop','sprint','record','training','achievements','shop-auto','write','settings','work','playtest','projects'];
const names=new Set(Object.keys(x));(require('fs').readFileSync(path.join(wt,'dist','bundle.js'),'utf8').match(/save\.x\.([a-z][A-Za-z]+)/g)||[]).forEach(m=>names.add(m.slice(7)));
console.log('fields',[...names].join());
for(const k of names)for(const v of vals){const s=JSON.parse(JSON.stringify(base));s.x=s.x||{};s.x[k]=v;try{const U=boot({store:{'kaput.v1':JSON.stringify(s)}});for(const p of screens){try{U.hash('#'+p);const h=U.html();if(!h||h.length<50)bad[k+' blank '+p]=JSON.stringify(v);if(/undefined|NaN|\[object/.test(h.replace(/<[^>]*>/g,' ')))bad[k+' junk '+p]=JSON.stringify(v);n++}catch(e){bad[k+' '+p+' '+e.message.slice(0,60)]=JSON.stringify(v)}}}catch(e){bad[k+' BOOT '+e.message.slice(0,80)]=JSON.stringify(v)}}
console.log(n,'screens',Object.keys(bad).length,'bad');console.log(Object.entries(bad).slice(0,40).map(a=>a.join(' <- ')).join('\n'));
