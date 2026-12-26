async function display(){
 const s=await chrome.storage.local.get(['mode','enabled']);
 const mode=s.mode||(s.enabled===false?'off':'convert');
 const paths={};
 for(const n of [16,24,32,48,64,128])paths[n]='/icons/'+(mode==='convert'?'on':mode)+n+'.png';
 await Promise.all([
  chrome.action.setIcon({path:paths}),
  chrome.action.setTitle({title:'Mermaid Copy｜'+({convert:'Mermaidに変換',remove:'図ごと削除',off:'オフ'})[mode]})
 ]);
}
chrome.storage.onChanged.addListener(display);
chrome.runtime.onInstalled.addListener(display);
chrome.runtime.onStartup.addListener(display);
display();
