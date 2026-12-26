const pref=chrome.storage.local;
async function display(enabled){
 const paths={};
 for(const n of [16,24,32,48,64,128])paths[n]='/icons/'+(enabled?'on':'off')+n+'.png';
 await Promise.all([
  chrome.action.setIcon({path:paths}),
  chrome.action.setTitle({title:'Mermaid Copy｜'+(enabled?'オン（クリックでオフ）':'オフ（クリックでオン）')})
 ]);
}
async function syncState(toggle=false){
 const {enabled=true}=await pref.get('enabled');
 const value=toggle?!enabled:enabled;
 if(toggle)await pref.set({enabled:value});
 await display(value);
}
let queue=Promise.resolve();
function update(toggle){queue=queue.catch(console.error).then(()=>syncState(toggle));return queue}
chrome.action.onClicked.addListener(()=>update(true));
chrome.runtime.onInstalled.addListener(()=>update(false));
chrome.runtime.onStartup.addListener(()=>update(false));
update(false);
