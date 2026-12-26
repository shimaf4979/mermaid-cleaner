const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});try{
 const p=await b.newPage();await p.goto('file://'+require('path').resolve(__dirname,'../index.html'));
 const out=await p.evaluate(async()=>{
 const res=[];
 for(const [name,code] of demoSet[0]){
 const {svg}=await mermaid.render('flat'+res.length,code);
 const t=document.createElement('template');t.innerHTML=svg;
 const line='#chatgpt-mermaid-demo{color:green;}'+[...t.content.querySelectorAll('text,foreignObject')].map(n=>n.textContent.trim()).join('').replace(/[\r\n]/g,'');
 const x=clean(line,'convert');
 res.push([name,x.partial,x.result.startsWith('```'),x.result===line.split('}')[1].trim(),clean(line,'remove').result==='']);
 }
 return res
 });
 console.log(out.length,out.filter(x=>x[1]!==1||x[2]||!x[3]||!x[4]));
 assert(out.every(x=>x[1]===1&&!x[2]&&x[3]&&x[4]));
 }finally{await b.close()}
})()
