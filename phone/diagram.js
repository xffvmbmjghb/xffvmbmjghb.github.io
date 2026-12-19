// Logical coordinates in the iPhone store capture. Each interchange has
// one label and hit area even when several platforms occupy the same node.
export const colors={BL:'#006fbc',R:'#e3002c',O:'#f8b61c',BR:'#c38c30',Y:'#fbe80d',G:'#028659',A:'#8169a9',RK:'#df253f',OT:'#ef8b28'}
export const line=id=>id.match(/^[A-Z]+/)?.[0]||'G'
const range=(name,n,first=1)=>Array.from({length:n},(_,i)=>name+String(i+first).padStart(2,'0'))
const segment=(x,y,n,dx,dy,side)=>Array.from({length:n},(_,i)=>[x+i*dx,y+i*dy,side])
const limits=(a,v,b)=>Math.min(b,Math.max(a,v))
export function network(stations){
 const byCode=new Map()
 stations.forEach((s,i)=>{s.i=i;for(const code of s.codes)byCode.set(code,s)})
 const paths=[]
 function track(id,codes,points,color=colors[id]){
   if(codes.length!==points.length)throw Error('Incomplete line '+id)
   const route=codes.map((code,i)=>{
     const s=byCode.get(code)
     if(!s)throw Error('Missing '+code)
     const [x,y,side,label]=points[i]
     if(s.x==null)Object.assign(s,{x,y,side,label,color:s.codes.length>1?'#373634':color})
     else if(x!==s.x||y!==s.y)throw Error('Join '+code)
     return s
   })
   paths.push({color,route})
 }
 track('BL',range('BL',23),[
   ...segment(-56,1730,7,0,-107,'l'),[-56,966,'r'],[-2,882,'t'],[147,856,'b'],[277,856,'tl'],[414,766,'tr','台北|車站'],[513,766,'b'],[607,766,'tr','忠孝|新生'],[782,766,'tr','忠孝|復興'],
   ...segment(905,766,8,143,0,'b')])
 track('R',range('R',28),[
   [1370,954,'t','廣慈/|奉天宮'],[1215,954,'b'],[1047,954,'t','台北101/|世貿'],[911,954,'b'],[782,954,'tr'],[690,954,'t','大安|森林公園'],[570,954,'tl'],[414,954,'bl','中正|紀念堂'],[414,864,'l','台大|醫院'],[414,766],[414,626,'tr'],[414,506,'r'],[414,421,'tr','民權|西路'],[414,283,'r'],
   ...segment(414,151,7,0,-119,'r'),...segment(312,-784,7,-101,-101,'r')])
 track('R',['R22','R22A'],[[312,-784],[169,-784,'b']],'#f49aba')
 track('G',range('G',19),[
   ...segment(728,1915,6,0,-125,'r'),[660,1199,'r'],[583,1121,'r'],[491,1031,'r'],[414,954],[306,951,'bl'],[277,856],[277,728,'l'],[414,626],[607,626,'tr','松江|南京'],[782,626,'tr','南京|復興'],[982,626,'t'],[1169,626,'t'],[1345,626,'t']])
 track('G',['G03','G03A'],[[728,1665],[549,1665,'b']],'#c5cf30')
 track('O',range('O',21),[
   [345,1562,'r'],[345,1438,'r'],[345,1325,'r'],[345,1233,'r'],[491,1031],[570,954],[607,766],[607,626],[607,505,'r'],[555,421,'tr'],[414,421],[296,421,'t'],[164,472,'l'],[96,540,'r'],[29,606,'br'],[-67,702,'b'],[-230,702,'b'],[-338,810,'l'],[-338,930,'l'],[-338,1050,'l'],[-338,1170,'l']])
 track('O',['O12',...range('O',5,50)],[[296,421],[136,344,'r'],[70,278,'r'],[0,208,'r'],[-84,124,'r'],[-168,40,'r']])
 track('BR',range('BR',24),[
   [1539,1451,'b'],[1412,1451,'b'],[1253,1451,'b'],[1097,1451,'b'],[1097,1310,'r'],[1097,1169,'r'],[978,1101,'b'],[783,1056,'r'],[782,954],[782,766],[782,626],[782,477,'r'],[782,357,'r'],[782,217,'r'],[874,89,'t'],[1033,89,'t'],[1170,89,'t'],[1307,89,'t'],[1444,89,'t'],[1581,89,'t'],[1720,89,'t'],[1835,204,'r'],[1906,348,'r'],[1906,766]])
 track('Y',range('Y',14,7),[
   [728,1540],[606,1540,'b'],[495,1540,'b'],[435,1438,'t'],[345,1438],[192,1438,'b'],[70,1438,'b'],[70,1323,'r'],[70,1233,'r'],[14,1123,'r'],[-151,958,'l'],[-230,702],[-230,552,'l'],[-230,403,'l']])
 return {stations,paths,byCode}
}

// Other systems are offline station diagrams. They do not share Taipei's
// distance or price tables.
export function otherSystems(){
 function system(lines){
   const paths=[],byCode=new Map(),stations=[]
   for(const [id,codes,names,start,step,color] of lines){
     const route=names.split(' ').map((name,i)=>{
       const code=codes[i]
       let s=stations.find(v=>v.name===name)
       if(!s){
         s={name,i:stations.length,codes:[],x:start[0]+step[0]*i,y:start[1]+step[1]*i,side:step[0]?'b':'r',color}
         stations.push(s)
       }else s.color='#373634'
       s.codes.push(code);byCode.set(code,s)
       return s
     })
     paths.push({color,route})
   }
   return {paths,byCode,stations}
 }
 return [
   system([['A','A1 A2 A3 A4 A5 A6 A7 A8 A9 A10 A11 A12 A13 A14a A15 A16 A17 A18 A19 A20 A21 A22'.split(' '),
    '台北車站 三重 新北產業園區 新莊副都心 泰山 泰山貴和 體育大學 長庚醫院 林口 山鼻 坑口 機場第一航廈 機場第二航廈 機場旅館 大園 橫山 領航 高鐵桃園 桃園體育園區 興南 環北 老街溪',[200,150],[0,115],colors.A]]),
   system([['G',('103a 103b '+range('',16,103).join(' ')).split(' '),
    '北屯總站 舊社 松竹 四維國小 文心崇德 文心中清 文華高中 文心櫻花 市政府 水安宮 文心森林公園 南屯 豐樂公園 大慶 九張犁 九德 烏日 高鐵臺中站',[200,150],[0,115],colors.G]]),
   system([['R','R3 R4 R4A R5 R6 R7 R8 R9 R10 R11 R12 R13 R14 R15 R16 R17 R18 R19 R20 R21 R22 R22A R23 R24 RK1'.split(' '),
    '小港 高雄國際機場 草衙 前鎮高中 凱旋 獅甲 三多商圈 中央公園 美麗島 高雄車站 後驛 凹子底 巨蛋 生態園區 左營 世運 油廠國小 楠梓科技園區 後勁 都會公園 青埔 橋頭糖廠 橋頭火車站 岡山高醫 岡山車站',[0,920],[0,-115],colors.R],
    ['O','O1 O2 O4 O5 O6 O7 O8 O9 O10 O11 O12 O13 O14 OT1'.split(' '),
    '哈瑪星 鹽埕埔 前金 美麗島 信義國小 文化中心 五塊厝 苓雅運動園區 衛武營 鳳山西站 鳳山 大東 鳳山國中 大寮',[-645,0],[215,0],colors.OT]])
 ]
}

function stroke(c,color,points,width=17.5){
 c.lineWidth=width;c.strokeStyle=color;c.lineCap='round';c.lineJoin='round'
 c.beginPath()
 for(let i=0;i<points.length;i++){
   const a=points[i-1],v=points[i],b=points[i+1]
   if(!a){c.moveTo(v.x,v.y);continue}
   if(!b||v.codes?.length>1){c.lineTo(v.x,v.y);continue}
   const near=p=>{
     const f=Math.min(.46,38/Math.hypot(p.x-v.x,p.y-v.y))
     return [v.x+(p.x-v.x)*f,v.y+(p.y-v.y)*f]
   }
   c.lineTo(...near(a));c.quadraticCurveTo(v.x,v.y,...near(b))
 }
 c.stroke()
}
function interchange(c){
 c.fillStyle='#948eaa';c.font='500 21px "PingFang TC",sans-serif'
 c.textAlign='center'
 stroke(c,'#cabfdf',[{x:-230,y:403},{x:49,y:656},{x:88,y:692},{x:310,y:692},{x:346,y:727}],9)
 for(const [x,y] of [[49,656],[346,727],[-230,403]]){
   c.beginPath();c.arc(x,y,14,0,Math.PI*2);c.fillStyle='#cabfdf';c.fill()
 }
 c.fillStyle='#9c9ca5';c.fillText('A2三重',103,656);c.fillText('A1',345,681);c.fillText('台北車站',345,704)
 c.setLineDash([3,8])
 for(const [a,b] of [[[354,735],[400,781]],[[325,726],[280,726]],[[42,647],[25,627]],[[-48,1088],[3,1123]],[[-59,966],[-133,953]]])stroke(c,'#777',[{x:a[0],y:a[1]},{x:b[0],y:b[1]}],6)
 c.setLineDash([])
 for(const [x,y,type] of [[730,357,'air'],[505,691,'rail'],[542,691,'fast']]){
   c.save();c.translate(x,y);c.fillStyle='#ebecee'
   c.beginPath();c.roundRect(-17,-17,35,35,10);c.fill()
   c.strokeStyle=c.fillStyle='#6b707b';c.lineWidth=2
   if(type==='air'){
     c.fill(new Path2D('M-1 -10h2l1 7 8 5v2L2 1v5l3 2v1h-10V8l3-2V1l-8 3V2l8-5Z'))
   }else{
     c.beginPath();c.roundRect(-7,-10,14,17,5);c.stroke()
     c.fillRect(-4,-7,8,6)
     c.stroke(new Path2D(type==='rail'?'M-5 6l-6 5M5 6l6 5M-4 10h8':'M-8 5l-2 5h20l-2-5M-4 3h8'))
   }
   c.restore()
 }
}
function node(c,s,val,selected){
 const {x,y,side}=s
 c.beginPath();c.arc(x,y,32.5,0,Math.PI*2);c.fillStyle=s.color;c.fill()
 c.beginPath();c.arc(x,y,23.7,0,Math.PI*2);c.fillStyle='white';c.fill()
 if(val!=null){
   c.fillStyle='#000';c.textAlign='center';c.font='bold 31px "Helvetica Neue",Arial,sans-serif'
   c.fillText(String(val),x,y+2,44)
 }
 const rows=(s.label||s.name).split('|')
 const upper=side.startsWith('t'),lower=side.startsWith('b')
 const left=side.endsWith('l'),right=side.endsWith('r')
 const dx=upper||lower?18:37
 const dy=upper||lower?(right||left?39:52):0
 let px=x+(left?-dx:right?dx:0)
 if(s.codes.includes('O10'))px+=14
 if(s.codes.includes('R08'))px+=14
 if(s.codes.includes('R09'))px+=6
 let py=y+(upper?-dy-(rows.length-1)*31:lower?dy:-(rows.length-1)*15.5)
 if(s.codes.includes('BL12'))py-=2
 if(s.codes.includes('O10'))py+=20
 if(s.codes.includes('O15')){px+=18;py-=31}
 if(s.codes.includes('BR08'))py-=14
 if(s.codes.includes('G11'))py+=13
 if(s.codes.includes('R08'))py+=14
 if(s.codes.includes('BL09'))py-=9
 if(s.codes.includes('O13')||s.codes.includes('O50')||s.codes.includes('O51'))py-=9
 c.textAlign=left?'right':right?'left':'center'
 c.fillStyle='#050b1a';c.font='500 28px "PingFang TC",sans-serif'
 s.labels=rows.map((row,i)=>{
   const w=c.measureText(row).width,cy=py+i*31
   c.fillText(row,px,cy)
   return [px-(left?w:right?0:w/2),cy-16,w,32]
 })
 if(selected){
   c.beginPath();c.arc(x,y,152,0,Math.PI*2);c.fillStyle='#00a38814';c.fill()
   c.beginPath();c.arc(x,y,17.5,0,Math.PI*2);c.fillStyle='#00a388';c.fill()
 }
}
export class Diagram{
 constructor(el,net,select){
   this.el=el;this.net=net;this.select=select
   this.c=el.getContext('2d',{alpha:false})
   this.pointers=new Map()
   const all=k=>net.stations.map(s=>s[k])
   this.bounds=[Math.min(...all('x')),Math.max(...all('x')),Math.min(...all('y')),Math.max(...all('y'))]
   const point=e=>{
     const b=el.getBoundingClientRect()
     const tx=new DOMMatrix(getComputedStyle(document.getElementById('hand')).transform).inverse()
     const p=tx.transformPoint(new DOMPoint(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2,0,0))
     return {x:p.x*934/el.clientWidth,y:p.y*934/el.clientWidth}
   }
   const pts=this.pointers
   el.onpointerdown=e=>{
     if(e.button!==0||pts.size>=2)return
     pts.set(e.pointerId,point(e));el.setPointerCapture(e.pointerId)
     this.start=pts.size===1?point(e):null
   }
   const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
   const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
   el.onpointermove=e=>{
     if(!pts.has(e.pointerId))return
     const prev=pts.get(e.pointerId),p=point(e),before=[...pts.values()]
     pts.set(e.pointerId,p)
     if(pts.size===2){
       const after=[...pts.values()]
       this.zoomAt(mid(...before),mid(...after),dist(...after)/Math.max(1,dist(...before)))
     }else{
       if(this.start&&dist(p,this.start)*el.clientWidth/934<5)return
       this.zoomAt(this.start||prev,p,1)
     }
     this.start=null
   }
   el.onpointerup=e=>{
     if(this.start&&pts.has(e.pointerId)&&dist(this.start,point(e))*el.clientWidth/934<7){
       const p=point(e),x=this.x+p.x/this.z,y=this.y+p.y/this.z
       const nearest=net.stations.map(s=>[s,Math.hypot(x-s.x,y-s.y)]).sort((a,b)=>a[1]-b[1])[0]
       const label=net.stations.find(s=>s.labels?.some(([a,b,w,h])=>x>=a&&y>=b&&x<=a+w&&y<=b+h))
       if(label&&nearest[1]>33)select(label)
       else if(nearest[1]<Math.max(65,15*934/el.clientWidth/this.z))select(nearest[0])
       else this.zoomAt(p,p,1.4)
     }
     pts.delete(e.pointerId);this.start=null
   }
   el.onlostpointercapture=el.onpointercancel=e=>{if(pts.delete(e.pointerId))this.start=null}
   el.onwheel=e=>{e.preventDefault();this.zoomAt(point(e),point(e),Math.exp(-limits(-.38,e.deltaY*.004,.38)))}
 }
 zoomAt(a,b,factor){
   const z=limits(.24,this.z*factor,3.8)
   this.x+=a.x/this.z-b.x/z;this.y+=a.y/this.z-b.y/z;this.z=z
   this.paint()
 }
 center(s,z=1){
   this.x=s.x-4;this.y=s.y+16;this.z=z;this.paint()
 }
 paint(){
   const {el,c,net,z}=this
   if(!el.isConnected||!el.clientWidth||!z)return
   const [x0,x1,y0,y1]=this.bounds
   this.x=limits(x0-50,this.x,x1+135);this.y=limits(y0-50,this.y,y1+50)
   const w=Math.max(934,Math.round(el.clientWidth*Math.min(3,devicePixelRatio))),h=Math.round(w*el.clientHeight/el.clientWidth)
   if(el.width!==w||el.height!==h){el.width=w;el.height=h}
   c.setTransform(1,0,0,1,0,0);c.fillStyle='white';c.fillRect(0,0,w,h)
   c.translate(w/2,h/2);c.scale(z*w/934,z*w/934);c.translate(-this.x,-this.y)
   c.textBaseline='middle'
   if(net.byCode.has('BL12'))interchange(c)
   for(const {color,route} of net.paths){
     const nodes=[]
     for(const v of route){
       // In the central district the curves turn between platforms,
       // leaving a straight line through the middle of the markers.
       if(color===colors.BL&&v.codes.includes('BL12'))nodes.push({x:367,y:766})
       if(color===colors.G&&v.codes.includes('G14'))nodes.push({x:277,y:626})
       if(v.codes.includes('O05')&&color===colors.O&&net.byCode.has('BL12'))nodes.push({x:345,y:1179})
       if(v.codes.includes('BR08')&&net.byCode.has('BL12'))nodes.push({x:782,y:1101})
       nodes.push(v)
       if(v.codes.includes('BL11')&&color===colors.BL)nodes.push({x:282,y:856})
       if(v.codes.includes('O12')&&route.length!==6)nodes.push({x:215,y:421})
       if(v.codes.includes('BL09'))nodes.push({x:25,y:856})

       if(v.codes.includes('O12')&&route.length===6)nodes.push({x:213,y:421})
       if(v.codes.includes('O06')&&color===colors.O)nodes.push({x:607,y:917})
       if(v.codes.includes('G10')&&color===colors.G)nodes.push({x:277,y:954})
     }
     stroke(c,color,nodes)
   }
   for(const s of net.stations){
     if(Math.abs(s.x-this.x)*z>467+260*z||Math.abs(s.y-this.y)*z>467*h/w+130*z)continue
     node(c,s,this.selected?.data?.[s.i]?.[this.mode],s===this.selected)
   }
 }
}
