// Intercept only a ChatGPT copy action, without accessing clipboard contents.
(()=>{
 const api=navigator.clipboard;
 if(!api)return;
 let until=0;
 document.addEventListener('mc-ready-v1',()=>{until=performance.now()+1800});
 function convert(text){
  if(!until||performance.now()>until||typeof text!=='string')return text;
  until=0;
  let value=text;
  const respond=e=>{if(typeof e.detail==='string'&&e.detail)value=e.detail};
  document.addEventListener('mc-result-v1',respond);
  try{document.dispatchEvent(new CustomEvent('mc-outgoing-v1',{detail:text}))}
  finally{document.removeEventListener('mc-result-v1',respond)}
  return value;
 }
 const writeText=api.writeText.bind(api);
 api.writeText=text=>writeText(convert(text));
 if(api.write){
  const write=api.write.bind(api);
  api.write=async items=>{
   if(until&&performance.now()<until&&items.length===1&&items[0].types.includes('text/plain')&&items[0].types.every(t=>t.startsWith('text/'))){
    let text;
    try{text=await (await items[0].getType('text/plain')).text()}catch{return write(items)}
    const result=convert(text);
    if(result!==text)return writeText(result);
   }
   return write(items);
  };
 }
})();
