if('serviceWorker' in navigator)navigator.serviceWorker.register('./metro-sw.js',{updateViaCache:'none'}).catch(()=>{});
const installButton=document.querySelector('#installMetro');
const brand=document.querySelector('nav a[href="./"]');
if(brand){
 brand.textContent='城跡｜雙北捷運生活圈';
 document.title='城跡｜'+document.title;
 const icon=document.createElement('img');
 icon.src='metro192.png';icon.width=32;icon.height=32;icon.alt='';
 icon.style.cssText='vertical-align:middle;margin-right:8px;border-radius:9px';
 brand.prepend(icon);
}
if(installButton){
 let pendingInstall;
 const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 installButton.hidden=!!standalone();
 installButton.textContent='安裝城跡';
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pendingInstall=e;installButton.hidden=false});
 window.addEventListener('appinstalled',()=>{installButton.hidden=true});
 installButton.onclick=async()=>{
   if(pendingInstall){
     const prompt=pendingInstall;pendingInstall=null;
     try{await prompt.prompt();return}catch{}
   }
   const dialog=document.createElement('dialog');
   dialog.style.cssText='background:#0b253e;color:white;max-width:min(88vw,380px);border:1px solid #477783;border-radius:20px;line-height:1.7;padding:24px';
   dialog.setAttribute('aria-label','安裝城跡');
   dialog.innerHTML='<b>將城跡加入主畫面</b><p>iPhone 或 iPad：用 Safari 開啟，點「分享」再選「加入主畫面」。</p><p>Android：開啟 Chrome 選單，選「加到主畫面」或「安裝應用程式」。若選單沒有這些選項，請改用系統瀏覽器。</p><small>離線可查車站索引與已快取的指南。地圖、影像和即時站況需要連線。</small><form method="dialog"><button style="width:100%;margin-top:16px;min-height:44px">關閉</button></form>';
   dialog.onclose=()=>dialog.remove();
   document.body.append(dialog);dialog.showModal();
 };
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
