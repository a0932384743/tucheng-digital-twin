const assert=require('node:assert/strict'),fs=require('node:fs'),html=fs.readFileSync('index.html','utf8');
const code=html.split('<script type="module">')[1].split('</script>')[0];
const section=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)));
const window={};Function('window',html.split('<script>')[1].split('</script>')[0])(window);
Function('window',fs.readFileSync('taiwan-stations.js','utf8'))(window);
const {stops,routes,countyOf}=Function('window',section('const stops=[','const codesOf=')+'return {stops,routes,countyOf}')(window);
const base='https://a0932384743.github.io/tucheng-digital-twin/';
const key=s=>s[4].split('/')[0];
const nationwide=new Set(window.taiwanStations.map(s=>s[3].split('/')[0]));
const file=s=>nationwide.has(key(s))?'station.html?station='+key(s):'station-'+key(s).toLowerCase()+'.html';
const name=s=>key(s).startsWith('IS')||s[0].endsWith('站')?s[0]:s[0]+'站';
const lines=s=>s[4].split('/').map(c=>routes[c.match(/^[A-Z]+/)[0]]+' '+c).join(' · ');
const distance=(a,b)=>Math.round(Math.hypot((a[1]-b[1])*100950,(a[2]-b[2])*111200));
const pages=new Set(['','about.html','privacy.html','contact.html']);
const ga=html.slice(html.indexOf('<script type="text/javascript">'),html.indexOf('</script>',html.indexOf('<script type="text/javascript">'))+9);
function page(path,title,desc,body,regional=false){
 assert(!pages.has(path));pages.add(path);
 fs.writeFileSync(path,`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}｜${path==='stations.html'?"全台車站生活圈":regional?"北台灣車站生活圈":"雙北捷運生活圈"}</title><meta name="description" content="${desc}">
<link rel="canonical" href="${base+path}"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${base+path}">
<link rel="manifest" href="metro.webmanifest"><meta name="theme-color" content="#0b253e">
<link rel="apple-touch-icon" href="metro192.png"><meta property="og:type" content="website">
<meta property="og:image" content="https://a0932384743.github.io/tucheng-digital-twin/metro-card.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><script defer src="metro-ui.js"></script>
${ga}
<style>
body{margin:auto;max-width:800px;padding:24px 5%;background:#091b2c;color:#edf6fc;font:16px/1.7 system-ui}
a{color:#8ee8d2;text-decoration:none}a:hover{text-decoration:underline}
nav,footer{display:flex;gap:20px;flex-wrap:wrap;justify-content:space-between}
header{margin:32px 0;padding:6% 5%;background:linear-gradient(120deg,#123a50,#124444);border-radius:22px}
h1{margin:.25em 0;line-height:1.3}small,footer{color:#b6cfdd;font-size:14px}
.cta{display:inline-block;background:#90efd5;color:#092836;padding:10px 16px;border-radius:12px;font-weight:bold}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(208px,100%),1fr));gap:10px}
section a{padding:14px;background:#102b41;border-radius:12px}small{display:block}
footer{margin-top:32px;border-top:1px solid #325266;padding-top:18px}
#availability{padding-bottom:16px;border-bottom:1px solid #395368}article{padding:16px;background:#102b41;border-radius:15px}strong{color:#91efd6;display:block}ul{padding:0;margin:0;max-height:238px;overflow:auto;list-style:none}li{padding:10px 0;border-bottom:1px solid #2c495e}button{color:#95f7dd;background:#123249;border:1px solid #487587;border-radius:9px;min-height:44px;padding:8px 14px;cursor:pointer}button:disabled{opacity:.65}nav a{padding:8px 0}#refresh{float:right}
</style><nav><button hidden id="installMetro">安裝</button><a href="./">◉ ${path==='stations.html'?"全台車站生活圈":regional?"北台灣車站生活圈":"雙北捷運生活圈"}</a><a href="stations.html">車站索引</a></nav>
<main>${body}</main><footer>站點依地圖收錄範圍，含規劃或建設中站點，營運資訊請查各運輸業者。<label><input type="checkbox" id="analyticsAllowed">允許 GA4 統計瀏覽</label></footer></html>`);
}
const card=(s,d='')=>`<a href="${file(s)}">${name(s)} ${d}<small>${countyOf(s)} · ${lines(s)}</small></a>`;
const legacy=stops.filter(s=>!nationwide.has(key(s)));
for(const s of legacy){
 const nearby=legacy.filter(t=>t!==s).sort((a,b)=>distance(a,s)-distance(b,s)).slice(0,5);
 const desc=`${lines(s)}。查看${name(s)}周邊停車場、YouBike 和路口影像，探索鄰近的${nearby.slice(0,3).map(name).join('、')}。`;
 page(file(s),name(s)+'周邊交通與停車指南',desc,`<header><small>${lines(s)}</small><h1>${name(s)}</h1><p>${desc}</p>
 <a class="cta" href="./?station=${key(s)}">開啟${name(s)} 3D 地圖 ↗</a></header>
 <div id="availability" data-lon="${s[1]}" data-lat="${s[2]}"${s[5]?' data-regional="true"':''}>
 <button id="refresh">重新整理</button><h2>800 公尺內站況</h2>
 <section><article id="car">停車場<strong>查詢中</strong><ul></ul></article><article id="bike">YouBike<strong>查詢中</strong><ul></ul></article></section>
 <small id="updated" role="status">${s[5]?'正在查詢 YouBike 資料…':'正在查詢雙北交通資料…'}</small>
 <small>僅加總有回報的站點，每 90 秒查詢。時間為來源更新或取得時間，超過 10 分鐘不計。${s[5]?'YouBike 依服務區回報顯示，當地即時停車尚未接入。':'資料來自雙北市政府及 YouBike，請以現場為準。'}</small>
 </div><script defer src="guide-live.js"></script>
 <h2>附近車站</h2><p>依站點中心直線距離排列，未計入河道、道路與出入口位置。</p>
 <section>${nearby.map(t=>card(t,' · 約 '+distance(s,t)+' m')).join('')}</section>
 <h2>出發前查詢</h2><p>開啟地圖後，展開「停車場」查看車位，或在 YouBike 清單確認可借車輛和可還空位。資料依各站周邊供應情形顯示。</p>
 <p>點選路口攝影機查看現場影像。道路顏色是模擬結果，請勿當作即時路況。</p>
 <a href="https://www.google.com/maps/dir/?api=1&amp;destination=${s[2]},${s[1]}">使用 Google 地圖導航至${name(s)}中心 ↗</a>`,Boolean(s[5]));
}
page('stations.html','車站索引','依路線瀏覽全台各縣市的車站、離島交通節點與周邊交通資訊。',`<header><small>全台 ${new Set(stops.map(countyOf)).size} 縣市 · ${stops.length} 個站點</small><h1>依路線找車站</h1><nav>${Object.entries(routes).map(([k,v])=>'<a href="#'+k+'">'+v+'</a>').join('')}</nav></header>`+Object.entries(routes).map(([k,v])=>{
 const code=s=>s[4].split('/').find(c=>c.match(/^[A-Z]+/)[0]===k);
 return `<h2 id="${k}">${v}</h2><section>${stops.filter(code).sort((a,b)=>code(a).localeCompare(code(b))).map(s=>card(s)).join('')}</section>`;
}).join(''),true);
fs.writeFileSync('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...pages].map(p=>'<url><loc>'+base+p+'</loc></url>').join('\n')+'</urlset>');
console.log(pages.size);
