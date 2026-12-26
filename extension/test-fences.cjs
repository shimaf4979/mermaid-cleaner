// Run with playwright-core, CHROME_BIN and a generated extension/content.js.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mc-test-'));
 for(const f of ['content.js','src','icons','popup.html'])fs.cpSync(path.join(__dirname,f),path.join(dir,f),{recursive:true});
 const manifest=require('./manifest.json');
 for(const s of manifest.content_scripts)s.matches=['http://localhost/*'];
 manifest.host_permissions=['http://localhost/*'];
 fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(manifest));
 const context=await chromium.launchPersistentContext('',{executablePath:process.env.CHROME_BIN,headless:true,args:['--disable-extensions-except='+dir,'--load-extension='+dir],permissions:['clipboard-read','clipboard-write']});
 try{
  const p=await context.newPage();
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<meta charset=utf-8><pre><button aria-label="コードをコピーする">Copy code</button></pre><button aria-label="コピーする">Copy</button><div style="white-space:pre-wrap" contenteditable="true" id="paste"></div>'}));
  await p.goto('http://localhost/test');
  await p.evaluate(()=>{
   document.addEventListener('copy',e=>{
    e.preventDefault();
    if(window.order==='htmlFirst')e.clipboardData.setData('text/html','<pre>wrong</pre>');
    e.clipboardData.setData('text/plain',window.sample);
    if(window.order==='htmlLast')e.clipboardData.setData('text/html','<pre>wrong</pre>');
   });
   for(const btn of document.querySelectorAll('button'))btn.onclick=()=>{
    const text=window.sample;
    if(window.order==='rich')return navigator.clipboard.write([new ClipboardItem({'text/html':new Blob(['<pre>wrong</pre>'],{type:'text/html'}),'text/plain':new Blob([text],{type:'text/plain'})})]);
    if(window.order==='plain')return navigator.clipboard.writeText(text);
    document.execCommand('copy');
   };
  });
  const src='flowchart TD\n  A --> B',md='```mermaid\n'+src+'\n```';
  const failures=[];
  for(const [action,order,sample,expected,rich=false] of [
   ['answer','rich',md,md],['answer','htmlFirst',md,md],['answer','htmlLast',md,md],
   ['code','plain',src,md],['code','rich','```\n'+src+'\n```',md],
   ['answer','plain','本文\n\n```\n'+src+'\n```','本文\n\n'+md],
   ['answer','rich','```js\nlet x=1\n```','```js\nlet x=1\n```',true],
   ['code','plain','let x=1','let x=1'],
   ['answer','rich','```\nmermaid\n'+src+'\n```',md],
  ]){
   await p.evaluate(([order,sample])=>Object.assign(window,{order,sample})&&true,[order,sample]);
   await p.click(action==='code'?'pre button':'body > button');
   await p.waitForTimeout(90);
   const [text,types]=await p.evaluate(async()=>[await navigator.clipboard.readText(),(await navigator.clipboard.read())[0].types]);
   if(!rich){
    await p.locator('#paste').fill('');
    await p.keyboard.press(process.platform==='darwin'?'Meta+v':'Control+v');
    const pasted=await p.locator('#paste').innerText();
    if(pasted.trim()!==expected)failures.push({action,order,pasted});
   }
   if(text!==expected||types.includes('text/html')!==rich)failures.push({action,order,text,types});
  }
  assert.deepEqual(failures,[]);
  console.log('9 clipboard format tests passed');
 }finally{await context.close();fs.rmSync(dir,{recursive:true,force:true})}
})();
