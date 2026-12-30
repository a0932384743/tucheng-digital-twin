"""Run python app.py and visit http://127.0.0.1:8000 (Python 3.10+)."""
import json
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import Request, urlopen
from urllib.parse import urlencode

BIKES = "https://data.ntpc.gov.tw/api/datasets/010E5B15-3823-4B20-B401-B1CF000550C5/json"
BOX = "24.965,121.435,24.982,121.455"


def download(url, data=None):
    req = Request(url, data, {"User-Agent": "TuchengDigitalTwin/1.0"})
    with urlopen(req, timeout=25) as response:
        return json.load(response)


def stations():
    result = {}
    for page in range(10):
        rows = download(f"{BIKES}?page={page}&size=1000")
        if not isinstance(rows, list):
            raise ValueError("Unexpected dataset")
        for row in rows:
            if row["sarea"] == "土城區" and str(row["act"]) == "1":
                result[row["sno"]] = [row["sna"], float(row["lng"]), float(row["lat"]),
                                      int(row["sbi_quantity"]), int(row["bemp"]), row["mday"]]
        if len(rows) < 1000:
            break
    if not result:
        raise ValueError("No station data")
    return list(result.values())


@lru_cache(maxsize=1)
def streets():
    query = f'[out:json][timeout:20];(way[building]({BOX});way[highway~"^(primary|secondary|tertiary|residential|unclassified)$"]({BOX}););out geom;'
    rows = download("https://overpass-api.de/api/interpreter", urlencode({"data": query}).encode())
    features = []
    for way in rows["elements"]:
        tags = way["tags"]
        points = [[pt["lon"], pt["lat"]] for pt in way["geometry"]]
        if len(points) < 2:
            continue
        height = 0
        if "building" in tags:
            if len(points) < 4 or points[0] != points[-1]:
                continue
            try:
                height = max(3, min(200, float(tags.get("building:levels", 5)) * 3))
            except ValueError:
                height = 15
        features.append([height, points])
    if not any(not h for h, _ in features):
        raise ValueError("No streets")
    return features


PAGE = r"""<!doctype html>
<html lang="zh-Hant"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>土城 • 移動觀測</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#081526;color:#e3f5ff;font:14px system-ui}
canvas{display:block}aside,footer{position:fixed;left:20px;padding:18px;background:#09182af2;border:1px solid #304963;border-radius:16px;max-width:calc(100% - 40px)}
aside{top:20px;width:310px}footer{bottom:18px;font-size:12px}
small,a,#source{color:#70f0cf}h1{font-size:24px;margin:6px 0 14px}
button,input{border:1px solid #365474;border-radius:8px;background:#132b44;color:inherit;padding:9px;cursor:pointer}
input,#list button{width:100%;text-align:left}button:hover{background:#245372}
#list{max-height:24vh;overflow:auto}#list button{margin-top:4px}
#details{color:#ffcb75}summary{cursor:pointer;margin:12px 0}
@media(max-width:600px){aside{top:8px;left:8px;padding:12px}footer{padding:9px;left:8px;bottom:8px}#list{max-height:14vh}}
</style>
<aside><small>NEW TAIPEI　/　MOBILITY</small><h1>土城・移動觀測</h1>
<p id="source">載入圖資中，請確認網路與 WebGL</p>
<button id="reset">回到土城站</button> <button id="traffic">模擬車流 ON</button>
<details open><summary id="count">YouBike 站況讀取中</summary>
<input id="search" placeholder="搜尋站名" aria-label="搜尋站名">
<p id="details">選擇站點查看來源時間</p><div id="list"></div></details></aside>
<footer>拖曳旋轉 · 右鍵平移 · 滾輪縮放　車流與樓高為示意<br>
© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> ·
<a href="https://data.gov.tw/dataset/146969">新北市交通局 YouBike 2.0</a></footer>
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"}}</script>
<script type="module">
import * as T from 'three';
import {OrbitControls} from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const scene=new T.Scene(), camera=new T.PerspectiveCamera(45,1,1,30000);
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
document.body.append(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);
controls.maxPolarAngle=1.49;
controls.minDistance=60;
function resize(){
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
}
onresize=resize;
resize();
function focusAt(x=0,z=0,d=850){
  controls.target.set(x,0,z);
  camera.position.set(x+d*.42,d,z+d*.76);
  controls.update();
}
$('reset').onclick=()=>focusAt();
focusAt();
scene.background=new T.Color(0x081526);
scene.add(new T.GridHelper(14000,280,0x254260,0x142c42),new T.HemisphereLight(0xffffff,0x5377ac,1.6));
const sun=new T.DirectionalLight(0xdafaff,2);
sun.position.set(4,6,2);
scene.add(sun);
const project=([lon,lat])=>new T.Vector3((lon-121.4443)*100950,1,(24.9731-lat)*111200);
const buildings=new T.MeshStandardMaterial({color:0x395979});
const asphalt=new T.LineBasicMaterial({color:0x5192ae});
const paths=[], cars=new T.InstancedMesh(new T.BoxGeometry(7,3,4),new T.MeshBasicMaterial({color:0xffbd66}),160);
cars.count=0;
cars.frustumCulled=false;
scene.add(cars);
$('traffic').onclick=()=>{
  cars.visible=!cars.visible;
  $('traffic').textContent='模擬車流 '+(cars.visible?'ON':'OFF');
};
function draw(height,points){
  if(!height){
    scene.add(new T.Line(new T.BufferGeometry().setFromPoints(points),asphalt));
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],length=a.distanceTo(b);
      if(length>45) paths.push({a,b,length});
    }
    return;
  }
  const shape=new T.Shape(points.map(v=>new T.Vector2(v.x,-v.z)));
  const geo=new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false});
  geo.rotateX(-Math.PI/2);
  scene.add(new T.Mesh(geo,buildings));
}
async function data(url){
  const r=await fetch(url);
  if(!r.ok) throw Error(url);
  return r.json();
}
async function city(){
  let rows;
  try{rows=await data('/streets')}
  catch{
    $('source').textContent='示意街區 · OSM 無法取得';
    for(let i=-900;i<=900;i+=100){
      const v=(x,z)=>new T.Vector3(x,1,z);
      draw(0,[v(i,-900),v(i,900)]);
      draw(0,[v(-900,i),v(900,i)]);
      for(let j=-900;j<900 && i<900;j+=100)
        draw(12+Math.random()*65,[v(i+14,j+14),v(i+80,j+14),v(i+80,j+80),v(i+14,j+80)]);
    }
    return;
  }
  for(const [h,pts] of rows) draw(h,pts.map(project));
  $('source').textContent='OSM 街區 · 土城站周邊約 2 km';
}
city();
const dummy=new T.Object3D();
renderer.setAnimationLoop(ms=>{
  cars.count=Math.min(paths.length,160);
  for(let i=0;cars.visible && i<cars.count;i++){
    const {a,b,length}=paths[Math.floor(i*paths.length/cars.count)];
    dummy.position.lerpVectors(a,b,(ms*.012/length+i*.618)%1);
    dummy.position.y=3;
    dummy.rotation.y=Math.atan2(a.z-b.z,b.x-a.x);
    dummy.updateMatrix();
    cars.setMatrixAt(i,dummy.matrix);
  }
  cars.instanceMatrix.needsUpdate=true;
  renderer.render(scene,camera);
});
const pins=new T.Group(), pole=new T.CylinderGeometry(6,6,1,10);
scene.add(pins);
const mint=new T.MeshBasicMaterial({color:0x53ffcd}), empty=new T.MeshBasicMaterial({color:0xff6077});
let bikes=[], selected='';
function filter(){
  $('list').replaceChildren();
  for(const [name,x,z,n,m,time] of bikes){
    if(!name.includes($('search').value.trim())) continue;
    const button=document.createElement('button');
    button.textContent=name.replace(/^YouBike2.0_/,'')+'　借 '+n+' / 還 '+m;
    button.onclick=()=>{
      selected=name;
      focusAt(x,z,350);
      $('details').textContent=name+' · '+time;
    };
    $('list').append(button);
  }
}
$('search').oninput=filter;
async function refresh(){
  try{
    const rows=await data('/bikes');
    bikes=rows.map(([name,lon,lat,n,m,time])=>{
      const {x,z}=project([lon,lat]);
      return [name,x,z,n,m,time];
    }).filter(([,x,z])=>Math.abs(x)<900 && Math.abs(z)<880);
    $('count').textContent='YouBike · '+bikes.length+' 站　可借 '+bikes.reduce((s,r)=>s+r[3],0)+' 輛';
  }catch{
    bikes=[];
    $('count').textContent='站況無法取得 · 60 秒後重試';
  }
  pins.clear();
  for(const [name,x,z,n] of bikes){
    const pin=new T.Mesh(pole,n?mint:empty);
    pin.scale.y=35+n*2;
    pin.position.set(x,pin.scale.y/2,z);
    pins.add(pin);
  }
  const current=bikes.find(r=>r[0]===selected);
  $('details').textContent=current?selected+' · '+current[5]:'選擇站點查看來源時間';
  filter();
  setTimeout(refresh,60000);
}
refresh();
</script></html>"""


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        try:
            if self.path == "/":
                body, mime = PAGE.encode(), "text/html"
            elif self.path in ("/streets", "/bikes"):
                rows = streets() if self.path == "/streets" else stations()
                body, mime = json.dumps(rows).encode(), "application/json"
            else:
                return self.send_error(404)
        except Exception as exc:
            print(exc)
            return self.send_error(502)
        self.send_response(200)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    print("Open http://127.0.0.1:8000")
    ThreadingHTTPServer(("127.0.0.1", 8000), Handler).serve_forever()
