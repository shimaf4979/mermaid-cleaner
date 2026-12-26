// Intercept only a ChatGPT copy action, without accessing clipboard contents.
(()=>{
 const api=navigator.clipboard;
 if(!api||window.__mermaidCopyBridgeV132)return;
 window.__mermaidCopyBridgeV132=true;
 let until=0;
 document.addEventListener('mc-ready-v1',()=>{until=performance.now()+3500});
 function convert(text){
  if(typeof text!=='string'||(!/(?:#chatgpt-mermaid|#mermaid-|`{3,}mermaid|~{3,}mermaid)/i.test(text)&&(!until||performance.now()>until)))return;
  until=0;
  let value;
  const respond=e=>{if(typeof e.detail==='string')value=e.detail};
  document.addEventListener('mc-result-v1',respond);
  try{document.dispatchEvent(new CustomEvent('mc-outgoing-v1',{detail:text}))}
  finally{document.removeEventListener('mc-result-v1',respond)}
  return value;
 }
 window.addEventListener('copy',e=>{
  if(!e.isTrusted||!e.clipboardData)return;
  const data=e.clipboardData,put=data.setData.bind(data);
  let changed=false;
  data.setData=(type,text)=>{
   if(changed&&type==='text/html')return;
   if(type==='text/plain'||type==='text'){
    const result=convert(text);
    if(result!==undefined){changed=true;data.clearData('text/html');return put(type,result)}
   }
   return put(type,text);
  };
 },true);
 const writeText=api.writeText.bind(api);
 api.writeText=text=>writeText(convert(text)??text);
 if(api.write){
  const write=api.write.bind(api);
  api.write=async items=>{
   if(items.length===1&&items[0].types.includes('text/plain')){
    let text;
    try{text=await (await items[0].getType('text/plain')).text()}catch{return write(items)}
    const result=convert(text);
    if(result!==undefined)return writeText(result);
   }
   return write(items);
  };
 }
})();
