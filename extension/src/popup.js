const buttons=[...document.querySelectorAll('button')];
const statusLabel=document.querySelector('#connection');
function show(mode){
 for(const button of buttons)button.setAttribute('aria-pressed',button.dataset.mode===mode);
}
async function connect(){
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
 if(!tab?.url||!['https://chatgpt.com','https://chat.openai.com'].includes(new URL(tab.url).origin))return true;
 const target={tabId:tab.id};
 const ping=()=>chrome.tabs.sendMessage(tab.id,'mc-check').catch(()=>null);
 statusLabel.textContent='接続中';
 try{
  if(await ping()!==chrome.runtime.getManifest().version){
   await chrome.scripting.executeScript({target,world:'MAIN',files:['src/bridge.js']});
   await chrome.scripting.executeScript({target,world:'ISOLATED',files:['content.js']});
   if(await ping()!==chrome.runtime.getManifest().version)throw Error();
  }
  statusLabel.textContent='接続済み';
  return true;
 }catch{
  statusLabel.textContent='未接続・再読み込み';
  statusLabel.style.color='#a54110';
  return false;
 }
}
const ready=connect();
chrome.storage.local.get(['mode','enabled']).then(s=>show(s.mode||(s.enabled===false?'off':'convert')));
for(const button of buttons)button.onclick=async()=>{
 const mode=button.dataset.mode;
 await chrome.storage.local.set({mode});show(mode);
 if(await ready)window.close();
};
