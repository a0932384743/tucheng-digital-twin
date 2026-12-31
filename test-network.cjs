const assert=require('node:assert/strict'),html=require('node:fs').readFileSync('index.html','utf8');
const code=html.split('<script type="module">')[1].split('</script>')[0];
const section=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)));
const window={};Function('window',html.split('<script>')[1].split('</script>')[0])(window);
const {stops,zones,zoneAt,routes,lonlat}=Function('window',section('const stops=[','const codesOf=')+section('function zoneAt(','function nearestStop')+section('function lonlat(','const ntBase')+'return {stops,zones,zoneAt,routes,lonlat}')(window);
const codes=new Set;
for(const [n,x,y,i,c] of stops){
 assert.equal(zoneAt(y,x),i,n);assert(x>121.3&&x<121.8&&y>24.9&&y<25.3,n);
 for(const part of c.split('/')){
 assert(!codes.has(part),part);codes.add(part);assert(routes[part.match(/^[A-Z]+/)[0]],part);
 }
}
console.log(stops.length,zones.length,codes.size, Object.keys(routes).map(r=>r+':'+[...codes].filter(c=>c.match(/^[A-Z]+/)[0]===r).length));
assert.equal(stops.length,154);assert.equal(lonlat(250000,2766000)[0],121);assert(!Number.isFinite(lonlat(0,0)[0]));
const allIds=new Set([...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]));
for(const [,id] of code.matchAll(/\$\('([^']+)'\)/g))assert(allIds.has(id),id);
const distanceAt=Function('stops',section('const distanceAt=','function nearby')+'return distanceAt')(stops);
assert(distanceAt(2,121.444156,24.973183)<1);
assert(distanceAt(2,121.46,24.973183)>800);
async function mobility(){
 const {roadTint,modelSpeed}=Function(section('function modelSpeed','const flowLayer=')+'return {roadTint,modelSpeed}')();
 assert.deepEqual([9,15,22,30,43].map(roadTint),['#ff414f','#ff981c','#ff981c',null,null]);
 const speeds=Array.from({length:200},(_,i)=>modelSpeed({highway:'primary'},i));
 assert.equal(new Set(speeds).size,3);
 assert.equal(roadTint(modelSpeed({highway:'footway'},123)),null);
 assert(!/tdx.transportdata|trafficNear|shortFlow/i.test(html));
 const size=Function(section('function buildingSize','function prepareBuildings')+'return buildingSize')();
 assert.equal(size({height:'508 m'}).height,508);
 assert.equal(size({height:'100 ft'}).height,30.48);
 assert.equal(size({'building:levels':'10',building:'office'}).height,38);
 assert.equal(size({height:'12.5',building:'house','building:levels':6}).height,12.5);
 assert.equal(size({building:'garage'}).height,3);
 console.log('simulated road colors and building heights passed');
 const total=[];
 const bikes=Function('cachedFeed','paged','distanceAt','stationIDs','bikes','makeBike',section('async function stations(z)','let totalParks')+'return stations')(async()=>[],async()=>[{sno:'1001',sna:'測試站',lat:24.973183,lng:121.444156,act:1,sbi_quantity:9,bemp:7,mday:'20261230T133000'},{sno:'1002',sna:'過遠',lat:25.1,lng:121.4}],distanceAt,new Set(),total,v=>v);
 const result=await bikes(2);assert.equal(total.length,1);assert.equal(result[0].m,7);assert.equal(result[0].n,9);
 const [lon,lat]=lonlat(300000,2770000);assert(Math.abs(lat-25.04)<.05&&Math.abs(lon-121.495)<.01);
 let hits=0;
 const cached=Function('data',section('const feeds=new Map()','const distanceAt=')+'return cachedFeed')(async()=>++hits);
 await Promise.all([cached('same'),cached('same')]);assert.equal(hits,1);
 assert.equal(html.match(/hits\.sh\//g).length,1);
 console.log('station coverage, transfer codes, YouBike distance, parking CRS, request sharing and PV tag passed');
}
mobility().catch(e=>{console.error(e);process.exitCode=1});
const isTower=Function(section('const towerCenter=', 'function makeTower(')+'return taipei101Row')();
assert(isTower({height:'508'},[[121.56388,25.0345]]));
assert(!isTower({name:'101高第'},[[121.5648,25.0336]]));
assert(!isTower({name:'台北101'},[[121.5,25.03]]));
const tiers=[];
const make=Function('tiers','project','towerCenter',section('function makeTower(){','function landmarkView()').replace(/function panel[\s\S]*?glass\(0,119/, 'function panel(y0,y1){tiers.push([y0,y1])} function glass(y,h){tiers.push([y,y+h])} glass(0,119').split('  const geometry=mergeGeometries')[0].replace('if(towerModel)return;','')+'}return makeTower')(tiers,()=>({setY(){}}),[121.56481,25.033665]);make();
assert.equal(Math.max(...tiers.flat()),508);
assert.equal(tiers.filter(([a,b])=>b-a===36).length,8);
console.log('101 identity, eight tiers and 508 m height passed');
async function testViewer(){
 const sites=JSON.parse(section('const cameraSites=',';\nlet camZone').slice('const cameraSites='.length));
 assert.equal(new Set(sites.map(r=>r[3])).size,1751);
 const els={},make=()=>({focus(){},replaceChildren(child){this.child=child},removeAttribute(){this.src=''},load(){},canPlayType(){return 'maybe'}});
 const $=id=>els[id]??=make();
 const test=Function('$','document','fetch',section('let camZone=',"$('camClose').onclick=")+'return {viewCam,closeCam}')($,{createElement:make},async()=>({json:async()=>({data:{url:'https://cctvatis3.ntpc.gov.tw/flv/C000649'}})}));
 const video=sites.find(r=>r[3]==='C000649');
 await test.viewCam(video);
 const player=$('camMedia').child;
 assert.match(player.src,/hls\/C000649\/live.m3u8/);
 await test.viewCam(sites.find(r=>r[3].startsWith('https:')));
 assert.equal(player.src,''); assert.match($('camMedia').child.src,/snapshot/);
 test.closeCam();assert($('camBox').hidden);assert(!$('camMedia').child);
 const taipei=sites.filter(s=>s[3].startsWith('TPE:'));
 assert.equal(taipei.length,432);
 await test.viewCam(taipei[0]);
 assert.equal($('camSource').href,'https://its.taipei.gov.tw/');
 assert.equal($('camRetry').hidden,true);
 const freeway=sites.find(s=>s[3].includes('.freeway.gov.tw/'));
 await test.viewCam(freeway);
 assert.equal($('camMedia').child.src,freeway[3]);
 assert.equal($('camRetry').hidden,false);
 test.closeCam();
 const pending=test.viewCam(video);test.closeCam();await pending;assert(!$('camMedia').child);
 console.log('1751 unique camera sites, playback URL, switching and closing passed');
}
testViewer();

assert.equal(stops[0][4],'BL01/LB01');
assert.equal(zones.length,stops.length);
for(let i=1;i<=12;i++)assert(codes.has('LB'+String(i).padStart(2,'0')));
assert.equal(codes.size,177);
const lbButtons=stops.map(()=>({small:{},style:{},querySelector(){return this.small}}));
const fields={route:{children:lbButtons},lines:{value:'LB'},findStation:{value:''}};
const filterLB=Function('$','norm','stops','codesOf',section('function stationFilter()',"$('lines').onchange")+'return stationFilter')(id=>fields[id],s=>s.toLowerCase(),stops,i=>stops[i][4].split('/'));
filterLB();
assert.deepEqual(lbButtons.filter(b=>!b.hidden).map(b=>b.small.textContent),Array.from({length:12},(_,i)=>'LB'+String(i+1).padStart(2,'0')));
for(const q of ['臺北大學','台北大學','LB07','lb07']){
 fields.findStation.value=q;filterLB();assert.deepEqual(stops.filter((_,i)=>!lbButtons[i].hidden).map(s=>s[4]),['LB07']);
}
async function checkPacks(){
 const getZone=Function('dbRead','fetch',section('async function fetchZone','function mapWorker')+'return fetchZone')(async()=>null,async path=>new Response(require('node:fs').readFileSync(path)));
 for(const [,x,y,i,c] of stops.slice(143)){
  const result=await getZone({index:i,box:zones[i].box,localMap:c+'.gz',point:[(x-121.4443)*100950,(24.9731-y)*111200]},()=>{});
  assert(result.rows.some(r=>r[0])&&result.rows.some(r=>!r[0]),c);
 }
 console.log('Sanying search, route order and 11 compressed map packs passed');
}
checkPacks();
{
 const localZones=zones.slice();
 const {gridCell,revealProgress,previewBounds}=Function('zones','project',section('const extraCells=', 'const veil=')+'return {gridCell,revealProgress,previewBounds}')(localZones,([lon,lat])=>({x:(lon-121.4443)*100950,z:(24.9731-lat)*111200}));
 const id=gridCell(24.95,121.36);
 assert.equal(id,154);assert.equal(id,gridCell(24.95,121.36));assert.equal(gridCell(0,0),-1);
 const [west,north,east,south]=previewBounds(id);
 assert(west<east&&north<south&&east-west<680&&south-north<680);
 assert.deepEqual([-10,0,360,720,900].map(x=>revealProgress(1000+x,1000)),[0,0,.5,1,1]);
 console.log('fixed gap cells, projected bounds and 720 ms reveal passed');
}
