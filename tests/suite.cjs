const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{
const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage();await p.goto('file://'+require('path').resolve(__dirname,'../index.html'));
const r=await p.evaluate(async ([samples,flows])=>{
const bad=[],counts={},esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let k=0;
const css=['#chatgpt-mermaid-z{fill:red;}','\\#chatgpt-mermaid-\\_r_123\\_{font-family:"{A}";}@keyframes dash{to{opacity:0;}}','#mermaid-234 .edge{stroke:blue;}\n','#chatgpt-mermaid-new{color:green;}\n#chatgpt-mermaid-new .node{fill:white;}'];
async function test(group,name,input,check,del=''){
 counts[group]=(counts[group]||0)+1;
 try{
 const x=clean(input,'convert'),y=clean(input,'remove');
 if(y.result!==del)throw Error('削除 '+y.result.slice(0,20));
 if(x.partial||x.hits!==1||x.result.includes('chatgpt-mermaid'))throw Error('検出');
 const code=x.result.match(/```mermaid\n([\s\S]*?)\n```/)?.[1];
 if(!code||!check(code))throw Error('内容 '+code?.slice(-45));
 const {svg}=await mermaid.render('draw'+(++k),code);
 if(!svg.includes('<svg'))throw Error('SVG');
 }catch(e){bad.push([group,name,e.message.slice(0,80)])}
}
for(const [name,s] of samples){
 const html=esc(s),f='```mermaid\n'+s+'\n```';
 for(const [g,input] of Object.entries({raw:s,md:f,tilde:'~~~mermaid\r\n'+s+'\r\n~~~',four:'````mermaid\n'+s+'\n````',html:'<pre><code class="language-mermaid">'+html+'</code></pre>',div:'<div class="mermaid">'+html+'</div>',svgsource:'<svg data-mermaid="'+html+'"></svg>',cssSource:css[0]+s,body:'前文\n\n'+f+'\n\n後文'}))await test(g,name,input,x=>x===s,g==='body'?'前文\n\n後文':'')
}
const checks=['N0 --> N1,N1 --> N2','N1 --> N0,N1 --> N2','N0 <--> N1','N0 --- N1','N0 --> N1,N0 --> N2','P0->>P1: 発券,P1->>P0: 受取','P0->>P1: ping,P1-->>P0: pong','N0 --> N1,N1 --> N2','N2 --> N0','N0 --> N1,N0 --> N2,N1 --> N3,N2 --> N3','N0 <--> N1','N1 --> N0','N0 --> N1,N1 --> N2','-->|"OK"|','192.0.2.1:8080,N0 --> N1','P1->>P0: 入荷連絡'];
for(const [i,s] of flows.entries())for(const c of css)await test('arrows',i,c+s,x=>checks[i].split(',').every(t=>x.includes(t)));
for(let i=0;i<12;i++){
 const s='flowchart LR\nA'+i+'[入口'+i+'] -->|許可| B'+i+'[出口'+i+']';
 const {svg}=await mermaid.render('input'+i,s);
 await test('svg',i,svg,x=>x.includes('入口'+i)&&x.includes('出口'+i)&&x.includes('-->|"許可"|'));
 const flat='入口'+i+'出口'+i+'許可';
 const z=clean(css[i%4]+flat,'convert');counts.ambiguous=(counts.ambiguous||0)+1;
 if(z.partial!==1||z.result.trim()!==flat||clean(css[i%4]+flat,'remove').result.trim())bad.push(['ambiguous',i,'情報欠落'])
}
return {bad,counts,k}
},require('./synthetic.json'));
console.log(r.counts,r.k,r.bad.length,r.bad.slice(0,6));if(r.bad.length)process.exitCode=1;
}finally{await b.close()}
})()
