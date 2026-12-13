// read-screens: the words of every screen a new player can open, each line once, for reading through.
// Build first, then: node tools/read-screens.js <checkout folder> <out.txt>
const T=require(process.argv[2]+'/test/harness.js').boot({hash:'#home',ext:'window.__s={SCREENS:SCREENS,app:app,ACT:ACT};'});
const seen=new Set(),out=[];const txt=h=>h.replace(/<svg[\s\S]*?<\/svg>/g,'').replace(/<(option)[^>]*>/g,' ~').replace(/<\/(p|h\d|li|button|div|dt|dd|td|th|tr|label|summary|option|section|legend|a)>/g,'\n').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').split('\n').map(x=>x.replace(/\s+/g,' ').trim()).filter(x=>x.length>2);
for(const k of Object.keys(T.sandbox.__s.SCREENS)){if(/^(shop-|jobs-)/.test(k))continue;try{T.click('go',{to:k})}catch(e){out.push('ERR '+k+' '+e.message);continue}const l=txt(T.html()).filter(x=>!seen.has(x));l.forEach(x=>seen.add(x));out.push('\n## '+k+'\n'+l.join('\n'))}
require('fs').writeFileSync(process.argv[3],out.join('\n'));console.log(out.join('\n').length,Object.keys(T.sandbox.__s.SCREENS).length);
