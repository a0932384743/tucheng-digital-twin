const root=document.querySelector('#availability');
const x0=+root.dataset.lon,y0=+root.dataset.lat;
const distance=(x,y)=>Math.round(Math.hypot((x-x0)*100950,(y-y0)*111200));
const num=v=>/^\d+$/.test(String(v??'').trim())?Number(v):null;
const fresh=t=>Number.isFinite(t)&&Math.abs(Date.now()-t)<600000;
const timestamp=value=>{
 const s=String(value).trim().replace(/^(\d{4})(\d\d)(\d\d)T?(\d\d)(\d\d)(\d\d)$/,'$1-$2-$3T$4:$5:$6');
 if(s.includes(' CST '))return Date.parse(s.replace(' CST ',' GMT+0800 '));
 return Date.parse(s.replaceAll('/','-').replace(' ','T')+(/Z$|[+-]\d\d:?\d\d$/.test(s)?'':'+08:00'));
};
const clock=t=>new Date(t).toLocaleTimeString('zh-TW',{timeZone:'Asia/Taipei',hour:'2-digit',minute:'2-digit'});
async function read(url){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);
 try{
  const r=await fetch(url,{signal:ctrl.signal,cache:'no-store'});
  if(!r.ok)throw Error('feed');
  return await r.json();
 }finally{clearTimeout(timer)}
}
function lonlat(x,y){
  if(x>120&&x<123&&y>23&&y<26)return [x,y];
  if(!(x>100000&&x<400000&&y>2500000&&y<2900000))return [NaN,NaN];
  const a=6378137,e=.0066943800229,k=.9999,u=y/(k*a*(1-e/4-3*e**2/64-5*e**3/256));
  const t=(1-Math.sqrt(1-e))/(1+Math.sqrt(1-e));
  const p=u+(1.5*t-27*t**3/32)*Math.sin(2*u)+21*t*t/16*Math.sin(4*u)+151*t**3/96*Math.sin(6*u);
  const n=a/Math.sqrt(1-e*Math.sin(p)**2),d=(x-250000)/(n*k),b=Math.tan(p)**2,c=e/(1-e)*Math.cos(p)**2;
  return [121+(d-(1+2*b+c)*d**3/6)/Math.cos(p)*180/Math.PI,(p-Math.tan(p)*(1+c)*(d*d/2-(5+3*b+10*c-4*c*c-9*e/(1-e))*d**4/24))*180/Math.PI];
}
const ntBase='https://data.ntpc.gov.tw/api/datasets/',tpBase='https://tcgbusfs.blob.core.windows.net/blobtcmsv/TCMSV_';
async function paged(id,ttl){
  const out=[];
  for(let page=0;page<10;page++){
    const rows=await read(ntBase+id+'/json?size=1000&page='+page).catch(()=>read(ntBase+id+'/json?page='+page+'&size=1000'));
    if(!Array.isArray(rows))throw Error('Invalid inventory');
    out.push(...rows);
    if(rows.length<1000)break;
  }
  return out;
}
const inventory=new Map();
const bikeURL='https://apis.youbike.com.tw/json/station-yb2.json';
async function bikes(nt){
 const rows=nt?await paged('010E5B15-3823-4B20-B401-B1CF000550C5'):await read(bikeURL);
 const out=[];
 for(const r of rows){
   const d=distance(+r.lng,+r.lat),time=timestamp(nt?r.mday:r.time);
   const n=num(nt?r.sbi_quantity:r.available_spaces),m=num(nt?r.bemp:r.empty_spaces);
   if(!(d<=800)||!fresh(time)||n===null||m===null||Number(nt?r.act:r.status)!==1)continue;
   out.push({name:String(nt?r.sna:r.name_tw).replace(/^YouBike2.0_/,''),d,time,n,m});
 }
 return out;
}
async function parking(tp,backup){
 const id=r=>tp?'T'+String(r.id).trim():String(r.ID).trim().padStart(6,'0');
 if(!inventory.has(tp)){
   const rows=tp?(await read(tpBase+'alldesc.json')).data.park:await paged('b1464ef0-9c7c-4a6f-abf7-6bdf32847e68');
   const places=new Map();
   for(const r of rows){
     const d=distance(...lonlat(+(r.tw97x??r.TW97X),+(r.tw97y??r.TW97Y)));
     if(d<=800)places.set(id(r),{d,name:r.name||r.NAME});
   }
   inventory.set(tp,places);
 }
 const places=inventory.get(tp),out=new Map();
 if(!places.size)return [];
 try{
  let raw;
  if(tp){
   const url=tpBase+'allavailable.json';
   const latest=await read(url+'?v='+Math.floor(Date.now()/180000)).catch(()=>null);
   raw=fresh(timestamp(latest?.data?.UPDATETIME))?latest.data:(await read(url)).data;
  }else raw=await paged('e09b35a5-a738-48cc-b0f5-570b67ad9c78');
  const time=tp?timestamp(raw.UPDATETIME):Date.now();
  for(const r of tp?raw.park:raw){
   const key=id(r),n=num(tp?r.availablecar:r.AVAILABLECAR);
   if(places.has(key)&&fresh(time)&&n!==null)out.set(key,{...places.get(key),n,time});
  }
 }catch{}
 if(out.size<places.size){
  const b=await backup;
  const time=timestamp(b?.times?.[tp?'tp':'nt']||b?.readAt);
  if(fresh(time))for(const [key,place] of places){
   const n=num(b?.spaces?.[key]);
   if(n!==null&&!out.has(key))out.set(key,{...place,n,time});
  }
 }
 return [...out.values()];
}
function render(kind,rows){
 const bike=kind==='bike',box=document.getElementById(kind);
 const valid=rows.filter(r=>fresh(r.time)).sort((a,b)=>a.d-b.d);
 const sum=k=>valid.reduce((s,r)=>s+r[k],0);
 const summary=box.querySelector('strong'),list=box.querySelector('ul');
 list.replaceChildren();
 summary.textContent=valid.length?(bike?'可借 '+sum('n')+' 輛 · 可還 '+sum('m')+' 位':'汽車空位 '+sum('n')+' 格')+'（'+valid.length+' 處）':'暫無有效回報';
 for(const r of valid){
   const li=document.createElement('li'),detail=document.createElement('small');
   li.textContent=r.name;
   detail.textContent=r.d+' m · '+(bike?'借 '+r.n+' ／ 還 '+r.m:'空位 '+r.n)+' · '+clock(r.time);
   li.append(detail);list.append(li);
 }
}
let busy=false,last=0;
async function refresh(){
 if(busy||document.hidden)return;
 busy=true;last=Date.now();
 const button=document.getElementById('refresh');
 button.disabled=true;button.textContent='更新中…';
 render('bike',[]);render('car',[]);
 const url='https://raw.githubusercontent.com/a0932384743/tucheng-digital-twin/parking-data/parking.json';
 const backup=read(url+'?v='+Math.floor(Date.now()/180000)).catch(()=>null)
  .then(b=>fresh(timestamp(b?.readAt))?b:read(url)).catch(()=>null);
 const car=[],bike=[];
 const jobs=[false,true].map(tp=>parking(tp,backup).then(rows=>{car.push(...rows);render('car',car)}));
 jobs.push(bikes(false).catch(()=>bikes(true)).then(async rows=>{
   if(!rows.length)rows=await bikes(true);
   bike.push(...rows);render('bike',bike);
 }));
 const results=await Promise.allSettled(jobs);
 document.getElementById('updated').textContent='查詢時間 '+clock(Date.now())+(results.some(r=>r.status==='rejected')?' · 部分來源無法連線':'');
 busy=false;button.disabled=false;button.textContent='重新整理';
}
document.getElementById('refresh').onclick=refresh;
document.addEventListener('visibilitychange',()=>{if(Date.now()-last>=90000)refresh()});
setInterval(refresh,90000);refresh();
