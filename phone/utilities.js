import {btn,action,glyph,nav,esc,scroll} from './phone-ui.js'
import {city} from './forecast.js'
import {symbols} from './launcher.js'
// The station's game clock (自動, 營運中 or 收班後), else the device clock.
const clockNow=()=>window.bl12Clock?.now()??Date.now()
const taipeiTime=()=>new Date(clockNow()+28800000).toISOString().slice(11,16)
const localDate=()=>new Date(clockNow()+28800000)
const pad=n=>String(n).padStart(2,'0'),days='日一二三四五六'
const $=s=>document.querySelector(s)
const plus=(key,title)=>action(key,'Plus',title)
const time=(ms,seconds=false)=>{
 const n=Math.floor(Math.max(0,ms)/1000)
 return (seconds?pad(Math.floor(n/3600))+':':'')+pad(Math.floor(n/60)%60)+':'+pad(n%60)+(seconds?'':'.'+pad(Math.floor(ms%1000/10)))
}
const world=[['東京','Asia/Tokyo'],['台北','Asia/Taipei'],['倫敦','Europe/London'],['紐約','America/New_York'],['洛杉磯','America/Los_Angeles']]
function clockPage(a){
 const tab=a.tab
 const title=['世界時鐘','鬧鐘','碼錶','計時器'][tab]
 const tabs='<footer class="clocktabs">'+['Globe','AlarmClock','TimerReset','Timer'].map((s,i)=>btn('time'+i,glyph(s)+'<small>'+['世界時鐘','鬧鐘','碼錶','計時器'][i]+'</small>',i===tab?'active':'')).join('')+'</footer>'
 let html=''
 if(!tab)html=world.map(([name,zone],i)=>'<div class="city"><span><small id="offset'+i+'"></small>'+name+'</span><b id="city'+i+'"></b></div>').join('')
 if(tab===1)html=['05:00','18:00'].map((s,i)=>'<div class="city"><span>'+s+'<small>'+['早安','傍晚'][i]+'</small></span>'+btn('bell'+i,'','switch '+(a.bells[i]?'on':''),s)+'</div>').join('')+'<p>遊戲開啟時提醒</p>'
 if(tab===2)html='<div id="stopTime"></div><div class="timers">'+btn('lap',a.started?'計圈':'重置','lap')+btn('watch',a.started?'停止':'開始',a.started?'stop':'start')+'</div>'+a.laps.map((n,i)=>'<p class="laprow">第 '+(a.laps.length-i)+' 圈 <b>'+time(n)+'</b></p>').join('')
 if(tab===3)html=(a.deadline?'<div id="timerLeft"></div>':'<div class="duration"><input aria-label="分鐘" id="minutes" value="'+a.minutes+'" type="number" min="1" max="180"> 分鐘</div>')+btn('timer',a.deadline?'取消':'開始',a.deadline?'stop':'start')
 return nav('',action('calendar','CalendarDays','行事曆'))+scroll('<h1>'+title+'</h1>'+html,'clockBody')+tabs
}
function calendar(a,d){
 const month=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+a.month,1))
 const total=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+1,0)).getUTCDate()
 const buttons=Array.from({length:total},(_,j)=>btn('day'+(j+1),j+1,(a.date===j+1?'sel ':'')+(a.month===0&&j+1===d.getUTCDate()?'today':''))).join('')
 return nav('',action('clock','Clock','時鐘'))+scroll('<div class="month"><h1>'+month.getUTCFullYear()+'年 '+(month.getUTCMonth()+1)+'月</h1>'+action('prev','ChevronLeft','上個月')+action('next','ChevronRight','下個月')+'</div><div class="days">'+Array.from(days,c=>'<small>'+c+'</small>').join('')+'<i></i>'.repeat(month.getUTCDay())+buttons+'</div><p>'+a.date+' 日　星期'+days[(month.getUTCDay()+a.date-1)%7]+'</p>'+btn('route',esc(a.phone.t.r[2])+'<b>往'+esc(a.phone.t.dest)+'</b>','event')+btn('bus',esc(a.phone.t.schedule.times||a.phone.t.label),'event night'),'calBody')+btn('today','今天','pill')
}
const compass='<div class="dial"><div id="needle"><svg viewBox="0 0 320 320">'+Array.from({length:180},(_,i)=>'<path transform="rotate('+i*2+' 160 160)" d="M160 26v'+(i%15?10:19)+'" stroke="'+(i%15?'#999':'white')+'" stroke-width="1.6"/>').join('')+
 '<path fill="#f33" d="M160 9l-6 12h12Z"/>'+Array.from({length:12},(_,i)=>'<text transform="rotate('+i*30+' 160 160)" x="160" y="63" text-anchor="middle" font-size="14" fill="white">'+i*30+'</text>').join('')+
 Array.from('北東南西',(c,i)=>'<text transform="rotate('+i*90+' 160 160)" x="160" y="90" text-anchor="middle" font-size="23" fill="white">'+c+'</text>').join('')+'</svg></div><i></i></div>'
const item=(id,color,pic,title,info='')=>btn(id,'<i style="background:'+color+'">'+glyph(pic,20)+'</i>'+title+'<span>'+info+'</span>'+glyph('ChevronRight',16),'pref')

// Timers and drafts belong to the ride tab. The notes and checklist are optional
// local data. A restricted in-app browser can still run all screens in memory.
function read(key,initial){
 try{return JSON.parse(localStorage.getItem('ride.'+key))??initial}catch{return initial}
}
function save(key,data){try{localStorage.setItem('ride.'+key,JSON.stringify(data))}catch{}}
export class Utilities {
 constructor(phone){
   this.phone=phone
   this.tab=0;this.bells=[false,false];this.elapsed=0;this.minutes=5;this.laps=[]
   this.month=0;this.date=localDate().getUTCDate()
   this.memo=String(read('memo',''))
   const tasks=read('tasks',[])
   this.tasks=Array.isArray(tasks)?tasks.filter(v=>typeof v?.text==='string').slice(-40):[]
   phone.app.addEventListener('input',e=>{
     const field=e.target
     if(field.id==='notes')save('memo',this.memo=field.value)
     if(field.id==='lookup')for(const row of phone.app.querySelectorAll('.result'))row.hidden=!row.textContent.toLowerCase().includes(field.value.trim().toLowerCase())
   })
   phone.app.addEventListener('submit',e=>{
     if(!['todo','compose'].includes(e.target.id))return
     e.preventDefault()
     this.submit(e.target)
   })
 }
 submit(form){
   const text=form.querySelector('input').value.trim()
   if(!text)return
   form.querySelector('input').value=''
   if(form.id==='todo'){
     this.tasks.push({text,done:false})
     this.tasks=this.tasks.slice(-40)
     save('tasks',this.tasks)
   }else{
     this.phone.messages.push([taipeiTime(),text,true])
     this.phone.messages=this.phone.messages.slice(-24)
   }
   this.render()
 }
 page(id){
   const {phone:p}=this,t=p.t,d=localDate()
   const route=esc(t.r[2])+'　往'+esc(t.dest)
   const opt=on=>on?'開啟':'關閉'
   switch(id){
     case 'clock':return clockPage(this)
     case 'calendar':return calendar(this,d)
     case 'bearing':return nav('',action('route','pin','查看路線'))+compass+'<div id="angle"></div><div id="coord"></div><small>'+esc(city(t.coord))+'</small>'
     case 'notes':return nav('',btn('','完成'))+'<small>'+d.getUTCFullYear()+'年'+(d.getUTCMonth()+1)+'月'+d.getUTCDate()+'日　'+taipeiTime()+'</small><textarea id="notes" aria-label="備忘錄" placeholder="開始輸入…" spellcheck="false">'+esc(this.memo)+'</textarea>'+btn('history',glyph('bus')+' 搭車紀錄','notesLog')+'<footer>'+action('copy','Clipboard','複製')+action('insert','bus','插入站名')+action('append','CalendarDays','插入日期')+action('tasks','bell','提醒事項')+'</footer>'
     case 'history':return nav('搭車紀錄',action('route','pin','站序'),action('notes','ChevronLeft','備忘錄'))+scroll(btn('route',route+'　'+esc(t.stop.stopName),'event')+p.history.map(([time,line,name,what])=>'<div class="historyRow"><small>'+esc(time)+'　'+esc(line)+'</small><span>'+esc(name)+'</span><small>'+esc(what)+'</small></div>').join(''),'calBody')
     case 'tasks':return nav('',action('clock','Clock','時鐘'))+scroll('<h1>提醒事項 <span>'+((p.metro.alarm!=null?1:0)+this.tasks.filter(r=>!r.done).length)+'</span></h1>'+btn('alarm','<i>'+(p.metro.alarm!=null?glyph('bell',14):'')+'</i><span>發車提醒<small>'+(p.metro.alarm!=null?esc(p.metro.alarm.text):'點選車站設定提醒')+'</small></span>','task '+(p.metro.alarm!=null?'done':''))+this.tasks.map((r,i)=>btn('task'+i,'<i></i><span>'+esc(r.text)+'</span>','task '+(r.done?'done':''))).join(''),'tasks')+'<form id="todo"><input maxlength="100" placeholder="新增提醒事項" aria-label="新增提醒事項">'+plus('send','新增')+'</form>'
     case 'settings':return nav('')+scroll('<h1>設定</h1><div class="profile"><i>'+glyph('UserRound',38)+'</i><div>台北捷運<small>'+route+'</small></div></div><div class="prefs">'+item('quick','#858594','tune','控制中心')+item('lamp','#197efc','lamp','手電筒',opt(t.lamp))+item('steady','#008777','tune','穩定視角',opt(p.a.steady))+item('quality','#b8791e','tune','畫質與光照',window.bl12Quality?.label??'自動')+item('period','#3a3f8f','Clock','車站時段',{auto:'自動',day:'營運中',night:'收班後'}[window.bl12Clock?.mode??'auto'])+item('guide','#197efc','help','操作說明')+item('resetPaper','#34c2ed','Image','回復預設桌布')+'</div><div class="prefs">'+item('wallet','#1e1f24','card','錢包')+item('bus','#009f88','bus','Bus+')+'</div>','settingsBody')
     case 'messages':return nav(btn('bus','<div class="avatars"><img src="phone/bus.webp" alt=""></div>Bus+'),action('route','pin','位置'))+scroll('<small>今天　'+taipeiTime()+'</small>'+p.messages.slice(-12).map(([tm,text,mine])=>'<em>'+esc(tm)+'</em><p class="'+(mine?'out':'')+'">'+esc(text)+'</p>').join('')+btn('route',glyph('pin')+esc(t.stop.stopName)+'　站序','pinMessage')+'<footer>'+btn('find','換車')+'</footer>','conversation')+'<form id="compose">'+plus('insert','插入站名')+'<input maxlength="240" aria-label="訊息" placeholder="iMessage">'+action('send','ArrowUp','送出')+'</form>'
     case 'lookup':return nav('搜尋')+'<input id="lookup" type="search" autocomplete="off" placeholder="搜尋 App" aria-label="搜尋 App">'+scroll(symbols.map(([name,key])=>btn(key,name+glyph('ChevronRight',18),'result')).join(''))
   }
 }
 render(){
   const p=this.phone,id=p.page,html=this.page(id)
   if(!html)return false
   const draft=p.app.querySelector('#compose input')?.value
   p.app.innerHTML='<div class="stack ios '+id+(['clock','bearing'].includes(id)?' ink':' paper')+'">'+html+'</div>'
   const box=p.app.querySelector('.conversation')
   if(box){
     if(draft)$('#compose input').value=draft
     box.scrollTop=box.scrollHeight
   }
   if(id==='bearing')this.compass(true)
   this.tick(true)
   return true
 }
 tap(k){
   const p=this.phone,now=Date.now()
   if(k==='quick'){p.center.toggle(true);return true}
    if(k==='quality'){window.bl12Quality?.open();return true}
   if(k==='send'){const form=p.app.querySelector('form');if(form)this.submit(form);return true}
   if(k==='resetPaper'){$('#display').style.backgroundImage='';p.a.notice('已回復桌布');return true}
   if(k==='copy'){navigator.clipboard?.writeText(this.memo).then(()=>p.a.notice('已複製')).catch(()=>$('#notes')?.select());return true}
   if(k==='append'||k==='insert'){
     const field=$('#notes')||$('#compose input')
     const value=k==='append'?localDate().toISOString().slice(0,10):p.t.r[2]+'　'+p.t.stop.stopName
     field.setRangeText((field.value?'　':'')+value,field.selectionStart,field.selectionEnd,'end')
     if(field.id==='notes')save('memo',this.memo=field.value)
     field.focus();return true
   }
   if(k==='today'||k==='next'||k==='prev'){
     this.month=k==='today'?0:this.month+(k==='prev'?-1:1)
     this.date=k==='today'?localDate().getUTCDate():1
   }else if(/^day\d/.test(k))this.date=+k.slice(3)
   else if(/^time\d/.test(k))this.tab=+k.slice(4)
   else if(/^bell\d/.test(k)){const i=+k.slice(4);this.bells[i]=!this.bells[i]}
   else if(k==='watch'){if(this.started){this.elapsed+=now-this.started;this.started=0}else this.started=now}
   else if(k==='lap'){if(this.started)this.laps.unshift(this.elapsed+now-this.started);else{this.laps=[];this.elapsed=0}}
   else if(k==='timer'){
     if(this.deadline)this.deadline=0
     else{this.minutes=Math.min(180,Math.max(1,Math.round(+$('#minutes').value)||1));this.deadline=now+this.minutes*60000}
   }else if(/^task\d/.test(k)){
     const r=this.tasks[+k.slice(4)];r.done=!r.done;save('tasks',this.tasks)
   }else return false
   this.render()
   return true
 }
 compass(force=false){
   const degrees=(Math.round(this.phone.a.heading())%360+360)%360
   if(!force&&this.degrees===degrees)return
   this.degrees=degrees
   $('#needle').style.transform='rotate('+(-degrees)+'deg)'
   $('#angle').textContent=degrees+'° '+['北','東北','東','東南','南','西南','西','西北'][Math.round(degrees/45)%8]
 }
 tick(force=false){
   const p=this.phone,t=p.t,now=Date.now(),page=p.page
   const ring=text=>{p.a.notice(text);if(!t.parked)p.a.sound.play('alarm')}
   if(this.deadline&&now>=this.deadline){
     this.deadline=0;ring('計時結束')
     if(page==='clock'&&this.tab===3)this.render()
   }
   const hhmm=taipeiTime()
   for(const [i,h] of ['05:00','18:00'].entries())if(this.bells[i]&&hhmm===h&&this.rang!==h){
     this.rang=h;ring(h+(i?'　傍晚':'　早安'))
   }
   if(!p.open&&!force)return
   if(page==='bearing'){
     const [lon,lat]=t.coord
     $('#coord').textContent=lat.toFixed(5)+'° N　'+lon.toFixed(5)+'° E'
   }
   if(page!=='clock')return
   if($('#stopTime'))$('#stopTime').textContent=time(this.elapsed+(this.started?now-this.started:0))
   if($('#timerLeft'))$('#timerLeft').textContent=time(this.deadline-now+999,true)
   if(!this.tab&&(force||this.minute!==hhmm)){
     this.minute=hhmm
     world.forEach(([,timeZone],i)=>{
       const parts=new Intl.DateTimeFormat('en-GB',{timeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'shortOffset'}).formatToParts(now)
       const read=k=>parts.find(p=>p.type===k)?.value
       $('#city'+i).textContent=read('hour')+':'+read('minute')
       $('#offset'+i).textContent=read('timeZone')
     })
   }
 }
}
