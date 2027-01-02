const root=document.querySelector('#availability');
const x0=+root.dataset.lon,y0=+root.dataset.lat;
const regional=root.dataset.regional==='true';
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
const localSites=[["130092","俥亭員林平面停車場",121.44224,24.977787],["130103","土城中央二平面停車場",121.443462,24.982004],["130109","Times土城中央路二段第2停車場",121.445774,24.979159],["130011","捷運海山站轉乘停車場",121.449172,24.986984],["130112","Times土城慶樂街停車場",121.439555,24.972663],["130115","上源停車場",121.457571,24.979944],["130070","金城平面停車場",121.452852,24.979976],["130017","新北市土城區公所行政大樓前廣場停車場",121.443121,24.972264],["130071","學成公園地下停車場",121.450967,24.988405],["130072","員和公園地下停車場",121.442987,24.978805],["130081","Times土城興城路停車場",121.44057,24.97141],["130091","Times土城金城路商場停車場",121.453591,24.980626],["130126","晉呈資產管理有限公司明德停車場",121.450934,24.981337],["130132","土城區忠義公園地下停車場",121.440056,24.965244],["130131","Times土城清水路停車場",121.456963,24.98183],["130130","Times土城清水路第2停車場",121.456852,24.982163],["130014","土城區綜合體育場附設停車場",121.453888,24.987131],["130134","員和青年社會住宅地下停車場",121.448309,24.982455],["130056","土城區莒光四村平面停車場",121.446472,24.987083],["130003","土城區員林平面停車場",121.444102,24.976513],["130136","土城板院段平面停車場",121.457158,24.986563],["130137","新詠明德停車場",121.453215,24.98039],["130010","捷運永寧站轉乘停車場",121.435901,24.966484],["130116","宏達經營管理顧問有限公司學士停車場",121.446226,24.977081],["130099","萬應科技金城停車場",121.445915,24.97523],["130024","中央路加油站收費停車場",121.438278,24.968053],["130141","Times土城福祥街停車場",121.440689,24.979277],["130142","Times土城清水路第3停車場",121.455594,24.981114],["130143","土城莊園停車場",121.447409,24.981216],["130114","城市車旅土城中華停車場",121.444168,24.988959],["130097","土城醫院停車場",121.448762,24.976393],["130004","土城區裕生立體停車場",121.446578,24.984536],["130084","土城區中央公園地下停車場",121.44385,24.98297],["130146","和停有限公司忠義場停車場",121.439531,24.965264],["130113","俥萊土城中華場停車場",121.442002,24.983618],["130147","土城學士停車場",121.45131,24.980471],["130148","Times土城清水路第4停車場",121.455597,24.981156],["130149","宸原實業有限公司學海場停車場",121.447974,24.978943],["130055","土城國民運動中心停車場",121.455465,24.985286],["130095","土城青福街停車場",121.457875,24.979166],["130138","土城RICH停車場",121.441447,24.969447],["130121","新北高工地下停車場",121.448783,24.98404],["130150","聚源土城明德場停車場",121.448571,24.979347],["130093","土城區綜合球場平面停車場",121.453665,24.979221]];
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
   const rows=tp?(await read(tpBase+'alldesc.json')).data.park:await paged('b1464ef0-9c7c-4a6f-abf7-6bdf32847e68').catch(()=>[]);
   const places=new Map();
   if(!tp)for(const [key,name,x,y] of localSites){
     const d=distance(x,y);
     if(d<=800)places.set(String(key).padStart(6,'0'),{name,d});
   }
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
 if(regional)document.querySelector('#car strong').textContent='當地即時停車資料尚未接入';
 const url='https://raw.githubusercontent.com/a0932384743/tucheng-digital-twin/parking-data/parking.json';
 const backup=regional?null:read(url+'?v='+Math.floor(Date.now()/180000)).catch(()=>null)
  .then(b=>fresh(timestamp(b?.readAt))?b:read(url)).catch(()=>null)
  .then(async b=>{
    if(fresh(timestamp(b?.readAt)))return b;
    const f=await read('https://api.github.com/repos/a0932384743/tucheng-digital-twin/contents/parking.json?ref=parking-data');
    return JSON.parse(atob(f.content));
  }).catch(()=>null);
 const car=[],bike=[];
 const jobs=(regional?[]:[false,true]).map(tp=>parking(tp,backup).then(rows=>{car.push(...rows);render('car',car)}));
 jobs.push(bikes(false).catch(error=>{if(regional)throw error;return bikes(true)}).then(async rows=>{
   if(!rows.length&&!regional)rows=await bikes(true);
   bike.push(...rows);render('bike',bike);
 }));
 const results=await Promise.allSettled(jobs);
 document.getElementById('updated').textContent='查詢時間 '+clock(Date.now())+(results.some(r=>r.status==='rejected')?' · 部分來源無法連線':'');
 busy=false;button.disabled=false;button.textContent='重新整理';
}
document.getElementById('refresh').onclick=refresh;
document.addEventListener('visibilitychange',()=>{if(Date.now()-last>=90000)refresh()});
setInterval(refresh,90000);refresh();
