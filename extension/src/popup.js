const buttons=[...document.querySelectorAll('button')];
function show(mode){
 for(const button of buttons)button.setAttribute('aria-pressed',button.dataset.mode===mode);
}
chrome.storage.local.get(['mode','enabled']).then(s=>show(s.mode||(s.enabled===false?'off':'convert')));
for(const button of buttons)button.onclick=async()=>{
 const mode=button.dataset.mode;
 await chrome.storage.local.set({mode});show(mode);window.close();
};
