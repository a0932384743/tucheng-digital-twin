const sharp=require('sharp');
const icon='<rect width="512" height="512" rx="112" fill="#0b253e"/><path d="M70 367L249 188H442" stroke="#68eed1" stroke-width="48" fill="none"/><path d="M70 131H191L381 347H450" stroke="#64acff" stroke-width="48" fill="none"/><circle cx="231" cy="207" r="57" fill="white" stroke="#0b253e" stroke-width="18"/>';
for(const n of [192,512])sharp(Buffer.from(`<svg width="${n}" height="${n}" viewBox="0 0 512 512">${icon}</svg>`)).png().toFile('metro'+n+'.png');
sharp(Buffer.from(`<svg width="512" height="512"><rect width="512" height="512" fill="#0b253e"/><g transform="translate(64,64) scale(.75)">${icon}</g></svg>`)).png().toFile('maskable.png');
const svg=`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="bg" x2="100%" y2="100%"><stop stop-color="#081c32"/><stop offset="1" stop-color="#124556"/></linearGradient></defs>
<rect width="1200" height="630" fill="url(#bg)"/>
<g transform="translate(62,70) scale(.16)">${icon}</g>
<g font-family="Noto Sans CJK TC" fill="white"><text x="170" y="124" font-size="27" letter-spacing="5" fill="#94eddd">城跡  /  CITYTRACE</text>
<text x="60" y="290" font-size="91" font-weight="bold">雙北捷運生活圈</text>
<text x="69" y="372" font-size="36" fill="#b2dcf0">3D 街區地圖　停車空位　YouBike</text>
<text x="70" y="544" font-size="27" fill="#74f3d9">10 條路線　／　154 個站點</text></g>
<g fill="none" stroke-width="23" stroke-linejoin="round"><path stroke="#63a9fc" d="M680 660L1000 340V-20"/><path stroke="#fcb266" d="M810 -10V150L1230 570"/><path stroke="#68eed1" d="M900 660V530L1220 210"/></g>
${[[1000,340],[810,150],[900,440],[1000,95],[1090,430],[900,530],[787,553]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="22" fill="white" stroke="#10243c" stroke-width="9"/>`).join('')}</svg>`;
sharp(Buffer.from(svg)).png().toFile('metro-card.png');
