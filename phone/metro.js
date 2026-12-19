import {colors,line,network,otherSystems,Diagram} from './diagram.js'
import {feed} from './feeds.js'
const cities=['台北捷運','桃園機捷','台中捷運','高雄捷運']
// The station's game clock (自動, 營運中 or 收班後), else the device clock.
const clockNow=()=>window.bl12Clock?.now()??Date.now()
const time=()=>new Date(clockNow()+28800000).toISOString().slice(11,16)
const badge=code=>'<b class="number" style="background:'+colors[line(code)]+'">'+(code.match(/^[A-Z]+/)?.[0]||'')+'<br>'+code.replace(/^[A-Z]+/,'')+'</b>'
const number=n=>String(n).padStart(2,'0')
const label=s=>s.codes.join(' ' )+' '+s.name
const normalize=text=>text.toUpperCase().replaceAll('臺','台').replace(/\s+/g,'')
const countdown=sec=>sec<=0?'進站中':'<b>'+number(Math.floor(sec/60))+'</b>分<b>'+number(sec%60)+'</b>秒'
const link=(text,url)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+text+' ↗</a>'

// No secondary BL12 polling. Use the board's limited snapshot only while
// fresh. Other selected stations share a single optional provider budget.
function arrivals(rows,at,net){
 if(!Array.isArray(rows)||rows.length>40)return []
 const now=Date.now()
 return rows.flatMap(row=>{
   const id=row?.destinationStationId
   if(!net.byCode.has(id))return []
   const stamp=row.updateTime?Date.parse(String(row.updateTime).replace(' ','T')+'+08:00'):at
   const age=Math.max((now-at)/1000+Number(row.secondsAgo??0),(now-stamp)/1000)
   if(!(stamp<=now+10000&&age>=0&&age<=45))return []
   const val=String(row.estimateTime).trim()
   const match=val.match(/^(\d{1,2})(?:分\s*|:)([0-5]?\d)秒?$/)
   const secs=match?+match[1]*60+Number(match[2]):/^\d{1,3}$/.test(val)?+val:/進站|到站/.test(val)?0:NaN
   return secs>=0&&secs<=960&&secs-age>=-18?[[id,countdown(Math.ceil(secs-age))]]:[]
 })
}

export class Metro{
 constructor(phone,ui){
   this.p=phone;Object.assign(this,ui)
   this.city=0;this.mode=0;this.tickets=new Map()
   this.collapsed=new Set()
   this.load()
   window.addEventListener('blur',()=>this.cancel())
   document.addEventListener('visibilitychange',()=>this.cancel())
 }
 async load(){
   try{
     const r=await fetch(new URL('taipei.json',import.meta.url))
     if(!r.ok)throw Error()
     const {stations,schedule}=await r.json()
     this.nets=[network(stations),...otherSystems()]
     this.schedule=schedule
     this.net=this.nets[0]
     this.selected=this.net.byCode.get('BL12')
     if(this.pending)this.show(this.p.page)
   }catch{
     if(this.pending)this.p.app.innerHTML='<div class="stack metroList">'+this.act('retry','重新載入捷運資料')+'</div>'
   }
 }
 departures(){
   // The timetable uses signed minutes after service-day midnight.
   const now=clockNow(),day=86400000,offset=28800000
   const midnight=Math.floor((now+offset-350*60000)/day)*day-offset
   const date=new Date(midnight+offset)
   const holiday=!date.getUTCDay()||this.schedule.Holidays.includes(+date.toISOString().slice(0,10).replaceAll('-',''))
   const suffix=holiday?'Holiday':date.getUTCDay()===6?'Saturday':'Weekday'
   return ['East','West'].flatMap((name,i)=>{
     const times=this.schedule[name+suffix]
     const v=times.find(m=>midnight+Math.abs(m)*60000>=now)
     if(!v)return []
     const at=midnight+Math.abs(v)*60000
     const id=i?(v>0?'BL01':'BL05'):(v>0?'BL23':'BL21')
     return [{id,at,atLabel:new Date(at+offset).toISOString().slice(11,16),secs:Math.ceil((at-now)/1000)}]
   })
 }
 checkAlarm(){
   if(!this.alarm||clockNow()<this.alarm.at-60000)return
   if(clockNow()<this.alarm.at){
     const msg='發車提醒　'+this.alarm.text
     this.p.a.notice(msg,5400);this.p.a.sound.play('alarm')
     this.p.messages.push([time(),msg,false])
   }
   this.alarm=null
   if(this.p.page==='alarm')this.show('alarm')
 }
 tabs(active){
   return '<nav class="tabs">'+[['dashboard','home','首頁'],['nearby','pin','附近車站'],['route','train','捷運路線圖'],['settings','gear','設定']].map(([page,g,name])=>
     this.act(page,(g==='train'&&page===active?'<svg viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M6 1h12q4 0 4 4v12q0 3-3 3l3 3h-3l-3-3H8l-3 3H2l3-3q-3 0-3-3V5q0-4 4-4m1 4q-1 0-1 1v6q0 1 1 1h10q1 0 1-1V6q0-1-1-1zM6 15a1 1 0 1 0 0 2 1 1 0 1 0 0-2m12 0a1 1 0 1 0 0 2 1 1 0 1 0 0-2"/></svg>':this.icon(g)),page===active?'sel':'',name)).join('')+'</nav>'
 }
 show(page){
   const {p,act,esc,icon}=this,app=p.app
   this.pending=false
   if(!['route','bus','dashboard','nearby','find','alarm','wallet'].includes(page))return false
   if(!this.nets){
     this.pending=true
     app.innerHTML='<div class="stack metroList">'+act('retry','重新載入捷運資料')+'</div>'
     return true
   }
   this.cancel();this.diagram=null
   if(page==='bus'||page==='route'){
     p.page='route';this.expanded=false
     const title=cities.map((name,i)=>act('city-'+i,name,i===this.city?'sel':'')).join('')
     app.innerHTML='<div class="stack metro"><nav class="teal cities">'+title+'</nav><div class="metroBody"><canvas class="metroView" aria-label="捷運路線圖，可拖曳與縮放"></canvas><section class="metroSheet"></section></div>'+this.tabs('route')+'</div>'
     this.sheet=app.querySelector('.metroSheet')
     this.diagram=new Diagram(app.querySelector('.metroView'),this.net,s=>this.choose(s))
     this.details()
     this.diagram.center(this.selected||this.net.stations[0],this.city ? .84 : 1)
     return true
   }
   if(page==='dashboard'){
     const menu=[['route','train','捷運路線圖'],['find','search','搜尋車站'],['wallet','card','票價查詢'],['alarm','bell','發車提醒'],['nearby','pin','附近車站']]
     app.innerHTML='<div class="stack"><div class="teal"><div class="topbar">'+act('',''+icon('back'),'','主畫面')+act('find',icon('search')+' 搜尋捷運車站','find')+'</div><section class="hero"><img src="phone/bus.webp" alt=""><div><b>BL12　台北車站</b><small>板南線 · 第 3、4 月台</small></div></section></div><div class="panel scroll"><div class="shortcuts">'+menu.map(([a,b,c])=>act(a,icon(b)+c)).join('')+'</div><div class="category">最近車站</div>'+act('main','台北車站','nextName')+this.rows([this.nets[0].byCode.get('BL12')])+'</div>'+this.tabs(page)+'</div>'
     return true
   }
   const title={find:'搜尋車站',nearby:'附近車站',alarm:'發車提醒',wallet:'票價查詢'}[page]
   const head='<div class="teal topbar">'+act('route',icon('back'),'','捷運路線圖')+title+'</div>'
   let content=''
   if(page==='find')content='<input id="query" type="search" placeholder="站名或車站編號" aria-label="站名或車站編號" autocomplete="off">'
   if(page==='nearby')content=this.rows(['BL12','G13','R09','R11','BL13','BL11'].map(code=>this.nets[0].byCode.get(code)),0)
   if(page==='alarm'){
     this.options=this.departures()
     content='<p>台北車站 · 班表發車前 1 分鐘提醒</p>'+this.options.map(({id,at,atLabel},i)=>act('remind-'+i,badge(id)+'往 '+esc(this.nets[0].byCode.get(id).name)+'　'+atLabel+(this.alarm?.at===at&&this.alarm.id===id?' ✓':''),'stationRow')).join('')
     if(!this.options.length)content+='<p>已收班　首班車 06:00</p>'
     if(this.alarm)content+=act('forget','取消提醒','stationRow')
   }
   if(page==='wallet'){
     const start=this.city===0&&this.selected||this.nets[0].byCode.get('BL12')
     content='<p>從 '+esc(start.name)+' 出發</p>'+act('priceMap','捷運路線圖','stationRow')+
       this.nets[0].stations.filter(s=>s!==start).map(s=>act('station-0-'+s.i,esc(s.name)+'<span>全票 $'+start.data[s.i][1]+'　優惠票 $'+start.data[s.i][2]+'</span>','stationRow')).join('')
   }
   app.innerHTML='<div class="stack metroList">'+head+(page==='find'?content:'')+'<div class="panel scroll" id="results">'+(page==='find'?'':content)+'</div>'+this.tabs(page)+'</div>'
   const field=app.querySelector('#query')
   if(field){
     field.oninput=()=>{
       const value=normalize(field.value)
       app.querySelector('#results').innerHTML=this.nets.map((net,i)=>this.rows(net.stations.filter(s=>normalize(label(s)).includes(value)),i)).join('')||'<p>找不到車站</p>'
     }
     field.oninput()
   }
   return true
 }
 rows(stations,city=0){
   return stations.map(s=>this.act('station-'+city+'-'+s.i,s.codes.map(badge).join('')+this.esc(s.name),'stationRow')).join('')
 }
 choose(s,focus=true){
   this.selected=s;this.expanded=false
   if(s){
     this.p.history.unshift([time(),s.codes.join(' '),s.name,cities[this.city]])
     this.p.history.length=Math.min(this.p.history.length,24)
   }
   this.details()
   if(focus&&s)this.diagram.center(s,this.diagram.z)
   else this.diagram.paint()
 }
 action(key){
   const [verb,a,b]=key.split('-'),p=this.p
   switch(verb){
     case 'retry':this.load();return true
     case 'city':case 'station':case 'main':case 'priceMap':{
       const city=a==null?0:+a
       const old=this.selected
       this.city=city;this.net=this.nets[city];this.mode=verb==='priceMap'?1:0
       this.selected=verb==='station'?this.net.stations[+b]:
         (verb==='priceMap'&&old?.data?old:this.net.byCode.get(['BL12','A1','103a','R10'][city]))
       p.show('route');return true
     }
     case 'closeStation':this.choose(null);return true
     case 'expand':this.expand(!this.expanded);return true
     case 'mode':this.mode=+a;this.details();this.diagram.paint();return true
     case 'section':{
       const row=this.sheet.querySelector('[data-sec="'+a+'"]')
       const closed=this.collapsed.has(a)
       if(closed)this.collapsed.delete(a);else this.collapsed.add(a)
       row.hidden=!closed
       row.previousElementSibling.setAttribute('aria-expanded',String(closed))
       if(!this.expanded){this.collapsed.delete(a);row.hidden=false;row.previousElementSibling.setAttribute('aria-expanded','true');this.expand(true)}
       return true
     }
     case 'remind':{
       const v=this.options[+a]
       if(v.at<clockNow())p.toast('班次已過')
       else{
         this.alarm={...v,text:v.atLabel+' 往'+this.nets[0].byCode.get(v.id).name}
         this.show('alarm');p.toast('已設定提醒')
       }
       return true
     }
     case 'forget':this.alarm=null;this.show('alarm');return true
     default:return false
   }
 }
 resize(){this.cancel();this.diagram?.paint()}
 cancel(){
   this.diagram?.pointers.clear()
   this.drag=null
   if(this.sheet)this.sheet.style.height=''
 }
 back(){
   if(this.expanded){this.expand(false);return true}
   if(this.city||!this.selected?.codes.includes('BL12'))return this.action('main')
   return false
 }
 expand(on){
   this.expanded=on;this.sheet.style.height=''
   this.sheet.classList.toggle('expanded',on)
   if(!on)this.sheet.querySelector('.journey').scrollTop=0
 }
 details(){
   const {act,esc,icon,sheet,selected:s,mode,diagram}=this
   diagram.selected=s;diagram.mode=mode
   sheet.hidden=!s
   if(!s)return
   const header='<header class="metroDrag">'+act('expand',s.codes.map(badge).join('')+'<strong>'+esc(s.name)+'</strong>','stationName','展開或收合車站資訊')+act('closeStation',icon('cross'),'closeStation','關閉')+'</header>'
   const tabs=(items,extra=0)=>'<div class="'+(extra?'ticketTypes':'switches')+'">'+items.map((name,i)=>act('mode-'+(i+extra),name,(extra?i+extra===mode:i===0?!mode:!!mode)?'sel':'')).join('')+'</div>'
   let body=''
   if(s.data){
     const section=(id,name,html)=>'<button data-do="section-'+id+'" aria-expanded="'+!this.collapsed.has(id)+'" class="disclosure">'+name+icon('down')+'</button><div data-sec="'+id+'" '+(this.collapsed.has(id)?'hidden':'')+'>'+html+'</div>'
     const departures=column=>s.ends.map(row=>'<p class="terminus">往 '+badge(row[0])+esc(this.net.byCode.get(row[0]).name)+'<strong>'+esc(row[column])+'</strong></p>').join('')
     const fields=['廁所位置','服務台位置','自行車進出','置物櫃']
     const info=s.info.map((v,i)=>v?'<h4>'+fields[i]+'</h4><p>'+esc(v)+'</p>':'').join('')+
       link('車站資訊圖','https://web.metro.taipei/pages2026/WebStation/'+s.query+'/3')
     const bikes=s.bikes.map(([d,name,address])=>'<h4>'+esc(name)+'　'+d+' m</h4><p>'+esc(address)+'</p>').join('')
     body=tabs(['旅程時間','票價查詢'])+(mode?tabs(['全票','優惠票'],1):'')+'<div class="shown">已顯示於圖上站點</div>'+
       section('eta','進站動態','<div id="estimates"></div>')+section('last','末班車',departures(2))+section('first','首班車',departures(1))+
       section('info','車站資訊',info)+section('bike','公共自行車',bikes+link('YouBike','https://www.youbike.com.tw/region/taipei/stations/'))
   }else{
     const route=this.net.paths.filter(v=>v.route.includes(s))
     body=route.map(({route})=>'<p>'+esc(route[0].name)+' — '+esc(route.at(-1).name)+'</p>'+route.map(v=>act('station-'+this.city+'-'+v.i,esc(label(v)),'stationRow')).join('')).join('')
   }
   sheet.innerHTML=header+'<div class="journey scroll">'+body+'</div>'
   sheet.classList.toggle('expanded',this.expanded)
   this.bindSheet()
   this.tick()
 }
 bindSheet(){
   const el=this.sheet,journey=el.querySelector('.journey')
   el.onpointerdown=e=>{
     if(this.drag||e.button!==0||e.target.closest('.closeStation,a'))return
     if(e.pointerType==='mouse'&&e.target.closest('.metroDrag'))e.target.closest('button,header').setPointerCapture(e.pointerId)
     this.drag={id:e.pointerId,y:e.clientY,start:el.offsetHeight,top:journey.scrollTop,handle:!!e.target.closest('.metroDrag')}
   }
   el.onpointermove=e=>{
     const d=this.drag
     if(d?.id!==e.pointerId)return
     const dy=d.y-e.clientY
     if(Math.abs(dy)<6&&!d.sliding)return
     if(!d.sliding&&this.expanded&&!d.handle&&(d.top>1||dy>0))return
     d.sliding=true
     el.style.height=Math.min(el.parentNode.clientHeight,Math.max(d.start+dy,el.clientWidth*.27))+'px'
     journey.scrollTop=0
   }
   el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
     const d=this.drag
     if(d?.id!==e.pointerId)return
     this.drag=null
     if(d.sliding)this.expand(e.type==='pointerup'?e.clientY<d.y:this.expanded)
   }
   el.onwheel=e=>{
     if(!this.expanded&&e.deltaY>0){e.preventDefault();this.expand(true)}
     else if(this.expanded&&journey.scrollTop===0&&e.deltaY<0){e.preventDefault();this.expand(false)}
   }
 }
 async request(s){
   const id=s.codes[0],now=performance.now()
   if(now<this.next||this.p.t.parked||document.hidden)return
   this.next=now+16000
   try{
     const result=await feed('https://apis.bus-plus.tw/v2/mrt/taipei/eta?stationId='+encodeURIComponent(id),rows=>{
       const at=Date.now()
       if(!arrivals(rows,at,this.nets[0]).length)throw Error('No fresh arrivals')
       return {at,rows}
     },{key:'metro',limit:32768,capacity:1})
     this.tickets.set(id,result)
   }catch{}
 }
 tick(){
   const s=this.selected,box=this.sheet?.querySelector('#estimates')
   if(!box||!s?.data||!this.p.open)return
   const main=s.codes.includes('BL12')
   let rows=[]
   if(!this.p.t.parked){
     if(main){
       const board=window.bl12Board
       if(board)rows=arrivals(JSON.parse(board.text),board.at,this.net)
     }else{
       const result=this.tickets.get(s.codes[0])
       if(result)rows=arrivals(result.rows,result.at,this.net)
       this.request(s)
     }
   }
   const local=main&&!this.p.t.parked&&!rows.some(([id])=>/^(BL|BR24)/.test(id))
   if(local)for(const d of this.departures())rows.push([d.id,d.secs<=44?'停靠中':countdown(d.secs-44),'班表'])
   const html=rows.map(([id,eta,source])=>'<div class="trainEta"><span>'+eta+'</span>往 '+badge(id)+this.esc(this.net.byCode.get(id).name)+(source?'<small>'+source+'</small>':'')+'</div>').join('')||
     '<p>'+(main&&this.p.t.parked?'已收班':'暫無即時資訊')+'</p>'
   if(this.previous!==html||!box.firstChild){box.innerHTML=html;this.previous=html}
 }
}
