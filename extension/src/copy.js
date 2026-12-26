// Runs in an isolated world. Only the user's outgoing copy is processed.
try{if(globalThis.__mcRuntime?.id===chrome.runtime.id)return}catch{}
globalThis.__mcRuntime=chrome.runtime;
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(msg==='mc-check')reply(chrome.runtime.getManifest().version);
});
const diagramSelector='svg[id*="mermaid"],svg[aria-roledescription="sequence"],svg[aria-roledescription^="flowchart"],svg:has(.flowchart-link),svg:has(.messageText),svg:has(.nodeLabel),[data-mermaid],[data-mermaid-source],pre.mermaid,code.language-mermaid,div.mermaid';
function sourceOf(el){
 for(const name of ['data-mermaid-source','data-mermaid','data-source','data-code']){
  const val=el.getAttribute(name)?.trim();
  if(val&&syntax.test(val))return val;
 }
 const pre=el.matches('code,pre')?el:el.querySelector('code.language-mermaid,pre.mermaid');
 if(pre&&syntax.test(pre.textContent.trim()))return pre.textContent.trim();
 if(el.matches('div.mermaid')&&!el.querySelector('svg')&&syntax.test(el.textContent.trim()))return el.textContent.trim();
}
function markdownCopy(box){
 if(!box.querySelector(diagramSelector)&&!selector.test(box.textContent))return;
 for(const group of box.querySelectorAll('[data-testid*="mermaid"],[class~="mermaid"],figure')){
  const source=group.querySelector('pre code.language-mermaid,pre.mermaid');
  if(source&&syntax.test(source.textContent.trim())&&group.querySelector('svg'))group.replaceWith(source.closest('pre'));
 }
 box.querySelectorAll('button,script,noscript,textarea,input,[role="button"]').forEach(el=>el.remove());
 const diagrams=[];
 const prefix='MERMAID'+crypto.randomUUID().replaceAll('-','')+'Q';
 for(let el of box.querySelectorAll(diagramSelector)){
  if(!box.contains(el))continue;
  let source=sourceOf(el);
  if(el.matches('code')&&el.parentElement?.matches('pre'))el=el.parentElement;
  const svg=el.matches('svg')?el:el.querySelector('svg');
  if(!source&&!svg)continue;
  if(mode==='remove'){el.remove();diagrams.push(null);continue}
  let out=source?{result:wrap(source),partial:0,estimated:0}:clean(svg.outerHTML,'convert');
  if(!source&&svg&&out.partial){
   const svgText=svg.cloneNode(true);
   svgText.querySelectorAll('style,defs,script,title,desc').forEach(n=>n.remove());
   const inferred=reconstruct(svgText.textContent);
   if(inferred)out={result:wrap(inferred),estimated:1,partial:0};
  }
  if(!out.result||out.result.startsWith('<svg'))continue;
  const marker=document.createElement('p');marker.textContent=prefix+diagrams.length+'Z';
  diagrams.push(out);el.replaceWith(marker);
 }
 box.querySelectorAll('style').forEach(el=>el.remove());
 const td=new TurndownService({headingStyle:'atx',codeBlockStyle:'fenced'});
 td.use(turndownPluginGfm.gfm);
 const text=td.turndown(box);
 const converted=clean(text,mode);
 if(!diagrams.length&&!converted.hits)return;
 for(const [i,out] of diagrams.entries()){
  if(!out)continue;
  const marker=prefix+i+'Z';if(!converted.result.includes(marker))return;
  converted.result=converted.result.replace(marker,()=>out.result);
  converted.partial+=out.partial;converted.estimated+=out.estimated;
 }
 return converted;
}
function notifyCopy(x){
 const el=document.createElement('div');el.setAttribute('role','status');
 el.textContent=x.error?x.error:mode==='remove'?'図を除いてコピーしました':x.partial?'元コードを取得できない図が'+x.partial+'件あります':x.estimated?'Mermaid に変換しました（接続を推定）':'Mermaid '+(x.result.match(/^`{3}mermaid/gmi)||[]).length+'図をコピーしました';
 el.style.cssText='position:fixed;bottom:70px;left:50%;transform:translateX(-50%);background:#123d38;color:white;z-index:2147483647;border-radius:10px;padding:10px 16px;font:14px system-ui;pointer-events:none';
 document.body.append(el);setTimeout(()=>el.remove(),1750);
}
function selectionCopy(e){
 if(mode==='off'||!chrome.runtime?.id||!e.isTrusted||!e.clipboardData||document.activeElement?.matches('textarea,input,[contenteditable=true]'))return;
 const sel=getSelection();if(!sel?.rangeCount||sel.isCollapsed)return;
 const box=document.createElement('div');box.append(sel.getRangeAt(0).cloneContents());
 const selected=sel.toString().trim();
 const result=markdownCopy(box)||(mode==='convert'&&syntax.test(selected)&&sel.anchorNode?.parentElement?.closest('pre,code')?clean(selected,mode):null);
 if(!result?.result)return;
 e.clipboardData.setData('text/plain',result.result);
 e.preventDefault();e.stopImmediatePropagation();notifyCopy(result);
}
window.addEventListener('copy',selectionCopy,true);
function answerFor(btn){
 const turn=btn.closest('article,[data-testid^="conversation-turn-"],[data-turn="assistant"],[data-message-author-role="assistant"]');
 if(!turn||turn.matches('[data-turn="user"]'))return;
 const answer=turn.querySelector('[data-message-author-role="assistant"]')||turn;
 if(answer.matches('[data-message-author-role="user"]'))return;
 const content=answer.querySelectorAll('.markdown');
 const box=document.createElement('div');
 for(const node of content.length?content:[answer])if(!node.parentElement?.closest('.markdown'))box.append(node.cloneNode(true));
 return box;
}
let active,mode='off';
function apply(s){
 mode=s.mode||(s.enabled===false?'off':'convert');
 active=null;job=null;
}
function refreshMode(){chrome.storage.local.get(['mode','enabled']).then(apply)}
refreshMode();
chrome.storage.onChanged.addListener(refreshMode);

const preview='[class~="group/mermaid-preview"]';
const menuButton='button[aria-label="図のオプション"],button[aria-label="Diagram options" i]';
const loading='[aria-label="Mermaid 図を読み込み中"],[aria-label*="loading mermaid" i]';
function answerRoot(btn){
 const controls=btn.closest('.turn-action-controls');
 if(controls)return controls.parentElement;
 const turn=btn.closest('article,[data-turn="assistant"],[data-testid^="conversation-turn-"]');
 if(turn)return turn;
 for(let el=btn.parentElement;el&&el!==document.body&&!el.matches('main');el=el.parentElement){
  if(el.querySelectorAll('button[aria-label="コピーする"],button[aria-label="Copy" i]').length>1)break;
  if(el.querySelector([preview,menuButton,loading].join(',')))return el;
 }
}
function until(find,ms){
 const value=find();if(value)return Promise.resolve(value);
 return new Promise(resolve=>{
  const finish=x=>{clearTimeout(timer);observer.disconnect();resolve(x)};
  const observer=new MutationObserver(()=>{const x=find();if(x)finish(x)});
  const timer=setTimeout(()=>finish(null),ms);
  observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-expanded','role']});
 });
}
function widgets(root){
 return [...new Set([...root.querySelectorAll([preview,menuButton,loading].join(','))].map(el=>
  el.closest('[class~="group/app-widget"]')?.parentElement||el.closest(preview)?.parentElement||el.parentElement))];
}
async function reveal(host,restore){
 let button=host.querySelector(menuButton);
 if(!button){
  host.scrollIntoView({block:'center',behavior:'instant'});
  button=await until(()=>host.querySelector(menuButton),2200);
 }
 if(!button)return false;
 const sourceItem=()=>[...document.querySelectorAll('[role=menuitem]')].find(el=>
  /^(ソースコードを表示|Show source(?: code)?|View source(?: code)?|Show code)$/i.test(el.textContent.trim())&&el.getClientRects().length);
 if(button.getAttribute('aria-haspopup')==='menu'){
  button.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'mouse',button:0,bubbles:true,cancelable:true,isPrimary:true}));
  button.dispatchEvent(new PointerEvent('pointerup',{pointerType:'mouse',button:0,bubbles:true,isPrimary:true}));
 }
 let item=await until(sourceItem,100);
 if(!item&&button.getAttribute('aria-expanded')!=='true')button.click();
 item=item||await until(sourceItem,550);
 if(!item){
  if(button.getAttribute('aria-expanded')==='true')document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  return false;
 }
 item.click();
 const code=await until(()=>[...host.querySelectorAll('code')].find(c=>c.textContent.trim()),1000);
 if(!code)return false;
 restore.push(host);
 return true;
}
// A page may ignore synthetic clicks. Keep a DOM copy ready for that case.
function fallbackAnswer(root){
 const copy=root.cloneNode(true);
 copy.querySelectorAll('.turn-action-controls').forEach(el=>el.remove());
 for(const code of copy.querySelectorAll('code')){
  if(!syntax.test(code.textContent.trim()))continue;
  const panel=code.parentElement?.parentElement;
  if(panel?.querySelector('button[aria-label="プレビュー"],button[aria-label="Preview" i]')){
   const pre=document.createElement('pre');
   pre.className='mermaid';pre.textContent=code.textContent;
   panel.replaceWith(pre);
  }else code.classList.add('language-mermaid');
 }
 return markdownCopy(copy);
}
let job, replay;
async function copySource(btn,root,hosts,token){
 const restore=[],positions=[];
 for(let el=root.parentElement;el;el=el.parentElement)if(el.scrollTop)positions.push([el,el.scrollTop]);
 const status=document.createElement('div');status.role='status';
 status.style.cssText='position:fixed;bottom:70px;left:50%;transform:translateX(-50%);background:#123d38;color:white;z-index:2147483647;border-radius:10px;padding:10px 16px;font:14px system-ui;pointer-events:none';
 document.body.append(status);
 try{
  for(const host of hosts){
   if(job!==token||!root.isConnected)return;
   status.textContent='Mermaid の元コードを取得中 '+restore.length+' / '+hosts.length;
   try{await reveal(host,restore)}catch{}
  }
  if(job!==token||!root.isConnected)return;
  // With the source panels open, ChatGPT serializes its original Markdown, including tables.
  const ticket=active={time:performance.now(),expected:hosts.length,root};
  document.dispatchEvent(new Event('mc-ready-v1'));
  replay=btn;
  if(btn.isConnected)btn.click();
  replay=null;
  await new Promise(resolve=>setTimeout(resolve,350));
  if(job===token&&active===ticket){
   active=null;
   try{
    const out=fallbackAnswer(root);
    if(!out?.result)throw Error();
    await navigator.clipboard.writeText(out.result);
    notifyCopy(out);
   }catch{notifyCopy({error:'コピーできませんでした。回答を選択してコピーしてください'})}
  }
 }finally{
  replay=null;status.remove();
  for(const host of restore.reverse()){
   const back=[...host.querySelectorAll('button')].find(b=>/^(プレビュー|Preview)$/i.test(b.getAttribute('aria-label')||b.textContent.trim()));
   back?.click();
  }
  for(const [el,top] of positions)el.scrollTop=top;
  if(job===token)job=null;
 }
}
window.addEventListener('click',e=>{
 if(!e.isTrusted||replay)return;
 active=null;job=null;
 if(mode==='off'||!chrome.runtime?.id)return;
 const btn=e.composedPath().find(x=>x.matches?.('button,[role="button"]'));
 if(!btn)return;
 const label=['data-testid','aria-label','title','data-state','data-action'].map(k=>btn.getAttribute(k)||'').join(' ')+' '+(btn.textContent||'').slice(0,40);
 if(/copy.link|リンクをコピー/i.test(label))return;
 if(/copy.code|コードをコピー|コードとしてコピー|copy as code/i.test(label)||(btn.closest('pre')&&/copy|コピー/i.test(label))){
  if(mode==='convert'){
   active={code:true,time:performance.now()};
   document.dispatchEvent(new Event('mc-ready-v1'));
  }
  return;
 }
 if(btn.closest('pre'))return;
 if(!/copy|コピー/i.test(label)&&!btn.closest('article,[data-turn],[data-testid^=conversation-turn]'))return;

 if(/copy-turn-action-button|コピーする|\bCopy\b/i.test(label)&&!btn.closest('[data-message-author-role="user"],[data-turn="user"]')){
  const root=answerRoot(btn);
  const hosts=root&&widgets(root);
  if(hosts?.length){
   if(mode==='convert'){
    e.preventDefault();e.stopImmediatePropagation();
    job={};copySource(btn,root,hosts,job);
   }else{
    active={time:performance.now()};document.dispatchEvent(new Event('mc-ready-v1'));
   }
   return;
  }
 }
 const box=answerFor(btn);
 if(box&&/copy-turn-action-button|コピーする|\bCopy\b/i.test(label)&&!btn.closest('[data-message-author-role="user"],[data-turn="user"]')&&box.querySelector('svg')&&box.querySelector(diagramSelector)&&!box.querySelector('[data-mermaid-source]')){
  let out;
  try{out=markdownCopy(box.cloneNode(true))}catch{}
  if(out&&typeof out.result==='string'){
   e.preventDefault();e.stopImmediatePropagation();
   navigator.clipboard.writeText(out.result).then(()=>notifyCopy(out),()=>{
    const tmp=document.createElement('textarea');tmp.value=out.result;document.body.append(tmp);tmp.select();
    const done=document.execCommand('copy');tmp.remove();if(done)notifyCopy(out);
   });
   return;
  }
 }
 active={box,time:performance.now()};
 document.dispatchEvent(new Event('mc-ready-v1'));
},true);
function convertedCopy(text){
 if(mode==='off'||!chrome.runtime?.id)return;
 if(active?.code&&performance.now()-active.time<3500&&!syntax.test(text.trim())&&!/^\s*(?:`{3,}|~{3,})/m.test(text))return;
 const candidate=clean(text,mode);
 if(active?.root&&mode==='convert'&&(candidate.partial||candidate.estimated||candidate.hits<active.expected)){
  try{
   const fallback=fallbackAnswer(active.root);
   if(fallback&&!fallback.partial&&!fallback.estimated&&(fallback.result.match(/^`{3}mermaid/gmi)||[]).length>=active.expected)return fallback;
  }catch{}
 }
 if(candidate.hits&&(!candidate.partial||mode==='remove'))return candidate;
 if(active&&performance.now()-active.time<3500&&active.box){
  try{
   const source=markdownCopy(active.box);
   if(source&&(!candidate.hits||source.partial<candidate.partial))return source;
  }catch{}
 }
 if(candidate.hits)return candidate;
}
document.addEventListener('mc-outgoing-v1',e=>{
 if(typeof e.detail!=='string')return;
 const expected=active?.expected;
 const result=convertedCopy(e.detail);if(result||!expected)active=null;
 if(expected&&result){
  const count=(result.result.match(/^`{3}mermaid/gmi)||[]).length;
  result.partial=Math.max(result.partial,expected-count);
 }
 // A rich paste target can discard the language tag even when the plain text
 // is already correct. Signal the bridge to keep only Markdown in that case.
 if(!result||(result.result===e.detail&&!/^[ \t]*`{3}mermaid[ \t]*$/mi.test(result.result)))return;
 document.dispatchEvent(new CustomEvent('mc-result-v1',{detail:result.result}));
 notifyCopy(result);
});
window.addEventListener('copy',e=>{
 if(!e.isTrusted||!e.clipboardData||mode==='off')return;
 const text=e.clipboardData.getData('text/plain');if(!text)return;
 const x=convertedCopy(text);if(!x||x.result===text&&!e.clipboardData.types.includes('text/html'))return;
 e.clipboardData.clearData();e.clipboardData.setData('text/plain',x.result);e.preventDefault();notifyCopy(x);
},false);
