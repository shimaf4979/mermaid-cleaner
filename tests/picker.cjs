const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});try{
 const p=await b.newPage();await p.goto('file://'+require('path').resolve(__dirname,'../index.html'));
 const r=await p.evaluate(async()=>{
 const bad=[];
 for(let i=0;i<examples.length;i++){
 picker.value=String(i);picker.dispatchEvent(new Event('change'));
 const prev=view.firstChild;
 for(let t=0;t<150&&prev===view.firstChild;t++)await new Promise(r=>setTimeout(r,15));
 if(view.querySelectorAll('svg').length!==1||prev===view.firstChild||clean(src.value,'remove').result.trim()!==(i?'':'## 注文の流れ'))bad.push([i,examples[i][0],view.textContent.slice(0,40)]);
 }
 return bad;
 });console.log('picker',r);assert.deepEqual(r,[]);
 }finally{await b.close()}
})()
