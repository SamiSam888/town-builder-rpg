// Install prompt for Chromium and an explicit home-screen guide for iOS.
let pendingInstall=null;
let appInstalled=false;
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();pendingInstall=event;});
window.addEventListener('appinstalled',()=>{appInstalled=true;pendingInstall=null;});
function isStandalone(){return appInstalled||matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;}
function installGuide(){
  document.getElementById('install-guide')?.remove();
  const dialog=document.createElement('dialog');dialog.id='install-guide';dialog.className='install-guide';
  const heading=document.createElement('h2');heading.textContent=isStandalone()?'Hearthwood is installed':'Install Hearthwood';
  const copy=document.createElement('p');copy.textContent=isStandalone()?'You are playing in the standalone home-screen app.':
    /iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1?
      'In Safari, open the Share menu, choose Add to Home Screen, then tap Add. You can launch Hearthwood from its icon.':
      'Open your browser menu and choose Install app or Add to Home screen. If no option is visible, open Hearthwood in Chrome or Safari.';
  const note=document.createElement('p');note.textContent='The game uses browser-local saves. Installing from the browser you already use is recommended.';
  const close=document.createElement('button');close.className='title-action primary';close.textContent='Done';close.onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.append(heading,copy,note,close);document.body.append(dialog);dialog.showModal();
}
window.hearthwoodInstall=async()=>{
  if(pendingInstall){
    const event=pendingInstall;pendingInstall=null;
    try{await event.prompt();await event.userChoice;}catch{installGuide();}
  }else installGuide();
};
if(import.meta.env.PROD&&'serviceWorker' in navigator){
  window.addEventListener('load',()=>navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js').catch(error=>console.warn('Offline support unavailable',error)));
}
