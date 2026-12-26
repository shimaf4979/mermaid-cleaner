// Runs in an isolated world. Only the user's outgoing copy is processed.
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
  const out=source?{result:wrap(source),partial:0,estimated:0}:clean(svg.outerHTML,'convert');
  if(!out.result||out.result.startsWith('<svg'))continue;
  const marker=document.createElement('p');marker.textContent=prefix+diagrams.length+'Z';
  diagrams.push(out);el.replaceWith(marker);
 }
 box.querySelectorAll('style').forEach(el=>el.remove());
 const text=fromHTML(box.innerHTML);
 const converted=clean(text,'convert');
 if(!diagrams.length&&!converted.hits)return;
 for(const [i,out] of diagrams.entries()){
  const marker=prefix+i+'Z';if(!converted.result.includes(marker))return;
  converted.result=converted.result.replace(marker,()=>out.result);
  converted.partial+=out.partial;converted.estimated+=out.estimated;
 }
 return converted;
}
function notifyCopy(x){
 const el=document.createElement('div');el.setAttribute('role','status');
 el.textContent=x.partial?'Mermaid の復元は一部のみです':x.estimated?'Mermaid に変換しました（接続を推定）':'Mermaid をコピーしました';
 el.style.cssText='position:fixed;bottom:70px;left:50%;transform:translateX(-50%);background:#123d38;color:white;z-index:2147483647;border-radius:10px;padding:10px 16px;font:14px system-ui;pointer-events:none';
 document.body.append(el);setTimeout(()=>el.remove(),1750);
}
function selectionCopy(e){
 if(!enabled||!chrome.runtime?.id||!e.isTrusted||!e.clipboardData||document.activeElement?.matches('textarea,input,[contenteditable=true]'))return;
 const sel=getSelection();if(!sel?.rangeCount||sel.isCollapsed)return;
 const box=document.createElement('div');box.append(sel.getRangeAt(0).cloneContents());
 const result=markdownCopy(box);if(!result?.result)return;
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
let active,enabled=false;
chrome.storage.onChanged.addListener((changes,area)=>{
 if(area==='local'&&changes.enabled){enabled=changes.enabled.newValue!==false;active=null}
});
chrome.storage.local.get({enabled:true}).then(x=>{enabled=x.enabled});
window.addEventListener('click',e=>{
 active=null;
 if(!enabled||!chrome.runtime?.id)return;
 const btn=e.target.closest?.('button,[role="button"]');
 if(!btn||!e.isTrusted||btn.closest('pre'))return;
 const label=['data-testid','aria-label','title'].map(k=>btn.getAttribute(k)||'').join(' ');
 if(!/copy|コピー/i.test(label)||/copy.code|コードをコピー|copy.link|リンクをコピー/i.test(label))return;
 const box=answerFor(btn);
 active={box,time:performance.now()};
 document.dispatchEvent(new Event('mc-ready-v1'));
},true);
// Request and response are synchronous. No clipboard read permission is used.
document.addEventListener('mc-outgoing-v1',e=>{
 if(!enabled||!active||performance.now()-active.time>1800||typeof e.detail!=='string')return;
 const text=e.detail;
 const box=active.box;active=null;
 if(/^(?:`{3,}|~{3,})mermaid\b/im.test(text)&&!selector.test(text))return;
 let result;
 const candidate=clean(text,'convert');if(candidate.hits)result=candidate;
 const source=box&&markdownCopy(box);
 if(source){
  const originalBlocks=text.split(/\r?\n/);
  const blocks=source.result.match(/```mermaid\n[\s\S]*?\n```/g)||[];
  const indexes=originalBlocks.flatMap((line,i)=>selector.test(line)&&line.includes('{')?[i]:[]);
  if(blocks.length&&indexes.length===blocks.length&&!source.partial&&indexes.every(i=>/^(?:\\)?#(?:chatgpt-mermaid|mermaid-)/i.test(originalBlocks[i])&&originalBlocks[i].includes('}'))){
   indexes.forEach((at,i)=>{originalBlocks[at]=blocks[i]});
   const replaced=originalBlocks.join('\n');
   if(!selector.test(replaced))result={...source,result:replaced};
  }else if(!result||!result.hits||result.partial>source.partial||result.estimated>source.estimated)result=source;
 }
 if(!result?.result||result.result===text)return;
 document.dispatchEvent(new CustomEvent('mc-result-v1',{detail:result.result}));
 notifyCopy(result);
});
