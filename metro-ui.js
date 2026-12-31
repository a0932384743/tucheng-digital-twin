if('serviceWorker' in navigator)navigator.serviceWorker.register('./metro-sw.js').catch(()=>{});
const installButton=document.querySelector('#installMetro');
if(installButton){
 let pendingInstall;
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pendingInstall=e;installButton.hidden=false});
 installButton.onclick=async()=>{await pendingInstall.prompt();installButton.hidden=true};
}
const padToggle=document.querySelector('#padToggle');
if(padToggle){
 const pad=document.querySelector('#pad');
 function openPad(open){
   pad.hidden=!open;
   padToggle.setAttribute('aria-expanded',String(open));
   padToggle.textContent=open?'✕ 收合':'✥ 地圖操作';
 }
 padToggle.onclick=()=>openPad(pad.hidden);
 openPad(!matchMedia('(max-width:700px)').matches);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){openPad(false);document.querySelector('#pinned').hidden=true}});
}

const siteFooter=document.querySelector('footer');
if(siteFooter&&!document.querySelector('.siteLinks')){
  siteFooter.insertAdjacentHTML('afterend','<nav class="siteLinks" aria-label="網站資訊"><a href="about.html">關於本站</a><a href="privacy.html">隱私權政策</a><a href="contact.html">聯絡我們</a></nav>');
}
