import {fingers} from './fingers.js'
import {ControlCenter} from './control-center.js'
import {HandsetBrowser} from './browser.js'
import {Utilities} from './utilities.js'
import {nav,action,btn,glyph} from './phone-ui.js'
import {Playlist} from './playlist.js'
import {icon} from './icons.js'
import {launcher} from './launcher.js'
import {foley} from './foley.js'
import {Metro} from './metro.js'
import {Cui} from './cui.js'
// The station's game clock (自動, 營運中 or 收班後), else the device clock.
const clockNow=()=>window.bl12Clock?.now()??Date.now()
const taipeiTime=()=>new Date(clockNow()+28800000).toISOString().slice(11,16)
const $=id=>document.getElementById(id)
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))
const act=(action,label,cls='',title='')=>'<button data-do="'+action+'" class="'+cls+'" '+(title?'aria-label="'+esc(title)+'"':'')+'>'+label+'</button>'
const statusIcons='<svg viewBox="0 0 70 18" fill="currentColor"><rect x="1" y="11" width="3.5" height="5" rx="1"/><rect x="6" y="8" width="3.5" height="8" rx="1"/><rect x="11" y="5" width="3.5" height="11" rx="1"/><rect x="16" y="2" width="3.5" height="14" rx="1"/><path d="M23 6q9-8 18 0l-2 2q-7-6-14 0m2 2q5-5 10 0l-2 2q-3-3-6 0m1.5 1.5q1.5-1.6 3 0L32 16z"/><rect x="45" y="4" height="11" width="21" rx="3" fill="none" stroke="currentColor"/><rect x="46.7" y="5.75" height="7.5" width="16.6" rx="1.5"/><rect x="67.7" y="8" height="3" width="1.4" rx=".8"/></svg>'

// The platform mixer must remain suspended overnight. Use a separate
// context for explicit handset gestures and music, under the same master mute.
class HandsetAudio{
 volume=.59
 constructor(actions){this.actions=actions}
 get muted(){return this.actions.muted}
 sounds={}
 enable(){
   if(this.muted||document.hidden||!window.AudioContext||window.stationLoad.failed)return
   mobileWeb.playback('phone')
   if(!this.ctx){
     try{this.ctx=new AudioContext()}catch{mobileWeb.playback('phone',false);return}
     this.output=this.ctx.createGain()
     this.output.connect(this.ctx.destination)
     foley(this.ctx,this.sounds)
   }
   this.output.gain.value=1
   if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{})
 }
 gain(level){
   const g=this.ctx.createGain()
   g.gain.value=level;g.connect(this.output);return g
 }
 duck(at){this.music?.gain.setTargetAtTime(this.volume,at,.025)}
 // With the platform mixer (src/audio.ts): a fresh context made inside the
 // player's tap. A playing song stops on the old one and starts on the new one.
 rebuild(){
   if(!this.ctx)return
   const song=this.playlist?.source?this.playlist:null
   song?.stop()
   this.music=null
   this.ctx.close().catch(()=>{})
   this.ctx=null
   this.enable()
   if(song)song.play()
 }
 suspend(){
   mobileWeb.playback('phone',false)
   if(!this.ctx)return
   this.output.gain.value=0
   this.ctx.suspend().catch(()=>{})
 }
 play(name){
   if(this.muted)return
   this.enable()
   if(name==='ui')name='button'
   if(!this.ctx||!this.sounds[name])return
   const s=this.ctx.createBufferSource()
   s.buffer=this.sounds[name];s.connect(this.output);s.start()
 }
}
export function mount(a){
 let toast
 a.notice=(s,time=2400)=>{
   clearTimeout(toast);$('notice').textContent=s
   toast=setTimeout(()=>$('notice').textContent='',time)
 }
 a.sound=new HandsetAudio(a)
 const p=new Phone(a)
 fingers($('buttons'));fingers($('utility'))
 $('phone').hidden=false
 $('phone').onclick=()=>p.toggle()
 $('phoneIcon').innerHTML=icon('phone')
 setInterval(()=>{if(!document.hidden)p.update('time')},500)
 return p
}

class Phone {
 constructor(actions){
   this.t={ready:true,epoch:1,coord:[121.517415,25.04631],schedule:{times:'首班車 06:00 · 末班車 00:49'},
      r:['','','BL12'],stop:{stopName:'台北車站'},dest:'南港展覽館',path:{bearing:()=>this.bearing||0},
      get parked(){return actions.closed},get lamp(){return actions.torch},
      get label(){return actions.closed?'已收班':'板南線'},
      get daylight(){const h=new Date(clockNow()+28800000).getUTCHours();return +(h>=6&&h<18)}}
   this.a=actions;this.a.heading=()=>this.bearing*180/Math.PI||0;this.open=false;this.page='';this.history=[]
   this.metro=new Metro(this,{act,esc,icon})
   this.player=new Playlist(actions.sound)
   this.player.notice=message=>this.a.notice(message)
   this.browser=new HandsetBrowser(this)
   this.month=0;this.messages=[];this.messages.push([taipeiTime(),'台北車站　板南線　3、4 月台',false])
   this.shots=[];this.photoIndex=0
   this.views=[{src:'phone/Wall.webp',caption:'台北黃昏',file:'Taipei-Sunset.webp'},
     {src:'phone/Midnight.webp',caption:'AROZMA　夜花森林',file:'AROZMA-Midnight.webp'},
     {src:'phone/campaign.webp',caption:'Bus+　下一站，準時到。',file:'Bus-Plus.webp'}]
   this.zoom=1;this.lastShot=0;this.app=$('apps');this.home=$('home');this.home.innerHTML=launcher();this.utilities=new Utilities(this)
   this.cui=new Cui(this) // 脆: the riders' feed
   const surface=$('surface'),display=$('display')
   const fit=()=>{
     if(!surface.clientWidth)return
     const scale=surface.clientWidth/393
     display.style.setProperty('--screen-scale',scale)
     display.style.setProperty('--logical-height',surface.clientHeight/scale+'px')
   }
   if(window.ResizeObserver)new ResizeObserver(fit).observe(surface)
   else window.addEventListener('resize',fit)
   fit()
   $('quick').innerHTML=statusIcons
   this.center=new ControlCenter(this)
   // The phone can dip just below our gaze. The only active target on
   // the exposed rim is a lift, never an icon behind the player's finger.
   this.rim=document.createElement('button')
   this.rim.id='liftHand'
   this.rim.setAttribute('aria-label','抬起手機')
   $('hand').append(this.rim)
   this.rim.onclick=()=>{this.pinned=true;this.dip(false)}
   this.touches=new Set()
   this.rest=0
   $('hand').addEventListener('pointerdown',e=>this.touches.add(e.pointerId),true)
   $('hand').addEventListener('pointermove',e=>{
     if(!this.dipped&&e.pointerType==='mouse')this.rest=performance.now()+800
   },true)
   const release=e=>{
     if(this.touches.delete(e.pointerId))this.rest=performance.now()+1250
   }
   for(const name of ['pointerup','pointercancel'])window.addEventListener(name,release,true)
   window.addEventListener('blur',()=>this.touches.clear())
   fingers($('hand'))
   $('hand').onclick=e=>{
     let btn=e.target.closest('[data-do]')
     if(btn&&this.home.contains(btn)){
       // Position the opening and closing animation at the tapped icon
       // in the phone's own unscaled coordinate system.
       let x=btn.offsetWidth/2,y=btn.offsetHeight/2,el=btn
       while(el&&el!==this.home){x+=el.offsetLeft;y+=el.offsetTop;el=el.offsetParent}
       this.app.style.transformOrigin=x/this.home.clientWidth*100+'% '+y/this.home.clientHeight*100+'%'
     }
     if(btn)this.action(btn.dataset.do,btn)
   }
   $('swipe').onclick=()=>{if(this.slid){this.slid=false;return}if(this.center.open)this.center.toggle(false);else if(this.page)this.show('');else this.toggle(false)}
   $('swipe').onpointerdown=e=>{this.slid=false;this.swiping=e.pointerId;this.y=e.clientY;$('swipe').setPointerCapture(e.pointerId)}
   $('swipe').onpointerup=e=>{if(this.swiping===e.pointerId&&this.y-e.clientY>24){this.slid=true;if(this.center.open)this.center.toggle(false);else this.show('');e.preventDefault()}}
   window.addEventListener('resize',()=>requestAnimationFrame(()=>{
     this.fitRim()
     this.metro.resize()
     if(this.page==='browser')this.browser.fit()

   }))
   this.update('time')
 }
 toggle(value=!this.open){
   this.a.raise(value)
   if(!value){this.center.toggle(false,true);this.metro.cancel()}
   this.open=value
   this.center.placeSpeaker()
   this.touches.clear()
   this.pinned=false;this.since=0;this.clearAt=0;this.rest=0
   this.dip(false)
   document.body.classList.toggle('raised',value);$('hand').inert=!value
   $('phone').setAttribute('aria-expanded',value);$('phoneIcon').innerHTML=icon(value?'down':'phone')
   if(this.page==='browser'){if(value&&!this.browser.root)this.browser.open();else if(!value)this.browser.close()}
   if(value){this.fitRim();this.update('resume');this.metro.resize()}
   else{document.activeElement?.blur();this.removeModal()}
   this.a.sound.play(value?'up':'down')
 }

 fitRim(){
   if(!this.open)return
   // Layout coordinates ignore the current CSS transform. A sliding
   // phone must never trigger its own return by moving clear of the glass.
   const hand=$('hand'),w=hand.offsetWidth
   this.glassLeft=(hand.offsetLeft+w*.065)/innerWidth
   this.glassTop=(hand.offsetTop+w*.014)/innerHeight
   this.glassBottom=(hand.offsetTop+w*1.18)/innerHeight
   hand.style.setProperty('--drop',Math.round(innerHeight-hand.offsetTop-w*.036-49)+'px')
 }
 dip(yes){
   if(yes===this.dipped)return
   this.dipped=yes
   $('hand').classList.toggle('dipped',yes)
   $('surface').inert=yes
 }
 sightline(x0,y0,x1,y1,score){
   if(!this.open)return
   const now=performance.now()
   const margin=(this.dipped||this.pinned) ? .065 : .018
   const overlap=score>0&&x1+margin>this.glassLeft&&y1>this.glassTop-margin&&
      y0<this.glassBottom+margin&&x0<.94&&y0<.92
   if(overlap){
     this.clearAt=now+850
     if(!this.since)this.since=now
   }else{
     this.since=0
     if(now>=this.clearAt)this.pinned=false
   }
   if(this.touches.size||this.pinned||now<this.rest||document.hidden)return
   if(this.page||this.center.open||this.modal||now>=this.clearAt)this.dip(false)
   else if(this.since&&now-this.since>190)this.dip(true)
 }
 frame(data){
   if(!this.open)return
   if(this.page==='bearing'){this.bearing=Math.atan2(data[3],data[5]);this.utilities.compass()}
   if(this.page==='camera'&&!this.center.open&&!document.hidden)this.renderView($('game'),performance.now()/1000)
 }
 key(e){
   if(this.dipped){this.dip(false);this.pinned=true}
   if(e.code==='KeyQ')return this.center.toggle()
   if(this.center.open){
     if(e.code==='Escape'||e.code==='Backspace')this.center.toggle(false)
     return
   }
   if(e.code==='Escape'||e.code==='Backspace'){
     if(this.modal)this.removeModal()
     else if(this.page==='sound'&&this.player.listed)this.player.list(false)
     else if(this.page==='route'&&this.metro.back())return
     else if(this.page==='cui'&&this.cui.back())return
     else if(this.page)this.show('')
     else this.toggle(false)
   }else if(e.code==='Enter'&&!this.page)this.show('bus')
 }
 show(page){
   this.dip(false)
   this.center.toggle(false,true)
   this.browser.close();this.removeModal();this.metro.cancel()
   this.page=page
   if(page==='photos')this.photoIndex=0
   if(page==='calendar'){this.utilities.month=0;this.utilities.date=new Date(clockNow()+28800000).getUTCDate()}
   if(page==='bearing')this.ahead=null
   this.app.classList.toggle('active',!!page)
   this.app.inert=!page;this.home.inert=!!page
   $('display').classList.toggle('light',page==='browser')
   if(!page){this.app.replaceChildren();this.update('time');return}
   if(page==='browser')this.browser.open()
   else if(page==='sound')this.player.show(this.app,m=>this.center.open||this.page!=='sound'?this.a.notice(m):this.toast(m))
   else if(page==='camera')this.camera()
   else if(page==='photos')this.gallery()
   else if(page==='cui')this.cui.show()
   else if(!this.metro.show(page))this.mini(page)
 }
 update(msg){
   if(msg==='hours')this.messages.push([taipeiTime(),this.t.parked?'已收班　首班車 06:00':'開放進站　末班車 00:49',false])
   this.metro.checkAlarm()
   if(msg==='time'||msg==='resume')this.utilities.tick()
   if(!this.open)return
   this.center.refresh()
   $('status').firstElementChild.textContent=taipeiTime()
   if(!this.page){
     const t=this.t
     $('display').classList.toggle('midnight',t.daylight<.5)
     this.home.querySelector('.widget b').textContent=t.r[2]
     this.home.querySelector('.widget i').textContent=t.stop.stopName
     this.home.querySelector('.widget small').textContent=t.parked?'已收班　首班車 06:00':'板南線 · 第 3、4 月台'
     this.home.querySelector('.balance b').textContent='$20'
     this.home.querySelector('.balance i').textContent='普通卡 · 起程票價'
     this.home.querySelector('.balance small').textContent='查詢票價'
   }
   if(this.page==='settings'&&msg!=='time')this.mini(this.page)
   if(this.page==='messages'&&msg==='hours')this.mini(this.page)
   if(this.page==='seating')this.mini(this.page)
   if(this.page==='route')this.metro.tick()
   if(msg==='time'||msg==='resume'){
     if(!this.page){
       const now=new Date(clockNow()+28800000)
       const s=now.getUTCSeconds(),m=now.getUTCMinutes()+s/60,h=now.getUTCHours()+m/60
       for(const [id,a] of [['sec',s*6],['min',m*6],['hrs',h*30]])$(id).setAttribute('transform','rotate('+a+' 32 32)')
       if(this.date!==now.getUTCDate()){
         this.date=now.getUTCDate()
         this.home.querySelector('.cal').innerHTML='<small>星期'+'日一二三四五六'[now.getUTCDay()]+'</small>'+this.date
       }
     }
     if(this.page==='sound')this.player.updateTime()
   }
 }
 menu(title,detail,items){
   this.app.querySelector('.hint')?.remove()
   this.removeModal()
   const m=this.modal=document.createElement('section')
   m.className='sheetMenu';m.innerHTML='<div><strong>'+esc(title)+'</strong><small>'+esc(detail)+'</small>'+items.map(([k,s])=>act(k,esc(s))).join('')+act('cancel','取消')+'</div>'
   m.addEventListener('click',e=>{if(e.target===m)this.removeModal()})
   this.app.appendChild(m)
 }
 removeModal(){this.modal?.remove();this.modal=null}
 toast(s,duration=1850){
   this.app.querySelector('.hint')?.remove()
   let el=document.createElement('div');el.className='hint';el.textContent=s;this.app.appendChild(el);setTimeout(()=>el.remove(),duration)
 }

 action(key,btn){
   const [verb,arg]=key.split('-'),n=+arg
   this.a.sound.play('ui')
   this.removeModal()
   if(this.utilities.tap(key)||this.metro.action(key,btn))return
   switch(verb){
     case 'cancel':return
     case 'guide':return this.menu('操作說明','拖曳手機外的畫面環顧，左下搖桿或 WASD 移動。P 收放手機，Q 控制中心可開手電筒，V 靜音，Esc 返回。點底部橫條回主畫面。',[])
     case 'balance':return this.show('wallet')
     case 'seats':return this.show('seating')
     case 'steady':this.a.motion();return this.mini('settings')
     case 'period':
       if(!arg){
         const mode=window.bl12Clock?.mode??'auto',mark=(k,t)=>['period-'+k,t+(mode===k?' ✓':'')]
         return this.menu('車站時段','自動依台北時間切換。營運中有列車和乘客；收班後月台熄燈、沒有列車。',[mark('auto','自動（台北時間）'),mark('day','營運中'),mark('night','收班後')])
       }
       window.bl12Clock?.set(arg)
       return this.mini('settings')
     case 'lamp':this.a.lamp();this.update('light');return
     case 'remove':if(this.photoIndex<this.shots.length)this.shots.splice(this.photoIndex,1);return this.gallery()
     case 'track':return this.player.act(arg)
     case 'shutter':this.nextPhoto=true;return
     case 'photo':this.photoIndex=n;return this.gallery()
     case 'paper':{
       const photo=this.album[this.photoIndex]
       $('display').style.backgroundImage='url("'+photo.src+'")'
       $('display').style.backgroundPosition=photo.src==='phone/Wall.webp'?'':'center'
       return this.show('')
     }
     case 'lens':this.zoom=n;this.app.querySelectorAll('[data-do^=lens]').forEach(v=>v.classList.toggle('sel',v===btn));return
     default:return this.show(key)
   }
 }
 // Capture only the in-game canvas. No device camera, microphone or
 // geolocation access. The contact sheet lasts for this ride tab.
 camera(){
   this.nextPhoto=false
   this.app.innerHTML='<div class="stack ios camera ink">'+nav('4 : 3',btn('route','台北'),action('','cross','關閉相機'))+
     '<div class="view"><canvas id="viewfinder" width="540" height="720" aria-label="拖曳環顧"></canvas><div class="lenses">'+[1,2].map(v=>act('lens-'+v,v+'×',v===this.zoom?'sel':'')).join('')+'</div></div>'+
     '<div class="modes">照片</div><div class="shutterRow">'+act('photos','<img src="'+(this.shots[0]?.src||'phone/Wall.webp')+'" alt="">','','照片')+act('shutter','','','快門')+action('route','pin','站序')+'</div></div>'
   const vf=$('viewfinder')
   let drag
   vf.onpointerdown=e=>{if(drag)return;drag=[e.clientX,e.clientY,e.pointerId];vf.setPointerCapture(e.pointerId)}
   vf.onlostpointercapture=e=>{if(e.pointerId===drag?.[2])drag=null}
   vf.onpointermove=e=>{
     if(e.pointerId!==drag?.[2])return
     const scale=69/vf.getBoundingClientRect().width/this.zoom
     this.a.look((e.clientX-drag[0])*scale,(e.clientY-drag[1])*scale)
     drag=[e.clientX,e.clientY,e.pointerId]
   }
 }
 renderView(road,t){
   if(!this.nextPhoto&&t-this.lastShot<.057)return
   this.lastShot=t
   // The renderer draws synchronously after read(). Sample before compositing,
   // without enabling preserveDrawingBuffer or touching WebGL state.
   queueMicrotask(()=>{
     const vf=$('viewfinder')
     if(!vf||!this.open||this.page!=='camera')return
     const w=Math.min(road.width,.75*road.height)/this.zoom,h=w/.75
     const draw=dst=>dst.getContext('2d',{alpha:false}).drawImage(road,(road.width-w)*.5,(road.height-h)*.5,w,h,0,0,dst.width,dst.height)
     draw(vf)
     if(!this.nextPhoto)return
     this.nextPhoto=false
     const still=document.createElement('canvas')
     still.width=Math.min(1200,Math.ceil(w/3)*3);still.height=still.width*4/3
     draw(still)
     const src=still.toDataURL('image/jpeg',.93)
     this.shots.unshift({src,caption:this.t.r[2]+'　'+this.t.stop.stopName+'　'+taipeiTime(),file:'Taipei-'+Date.now()+'.jpg'})
     this.shots=this.shots.slice(0,12)
     this.app.querySelector('.shutterRow img').src=src
     vf.animate([{opacity:.47},{opacity:1}],{duration:180})
     this.a.sound.play('shutter')
   })
 }
 get album(){return this.shots.concat(this.views)}
 gallery(){
   const album=this.album,current=album[this.photoIndex]
   const strip=album.map((s,i)=>act('photo-'+i,'<img src="'+s.src+'" alt="'+esc(s.caption)+'">',i===this.photoIndex?'selected':'')).join('')
   const download='<a class="round" download="'+current.file+'" href="'+current.src+'" aria-label="下載">'+glyph('ArrowDownToLine')+'</a>'
   this.app.innerHTML='<div class="stack ios paper photos">'+nav('照片',action('camera','Camera','拍照'))+
     '<a class="still" download="'+current.file+'" href="'+current.src+'"><img src="'+current.src+'" alt="'+esc(current.caption)+'"><small>'+esc(current.caption)+'</small></a>'+
     '<div class="thumbnails">'+strip+'</div><footer>'+download+act('paper','設為桌布','pill')+(this.photoIndex<this.shots.length?action('remove','Trash','刪除照片'):'<i></i>')+'</footer></div>'
   const bar=this.app.querySelector('.thumbnails')
   const item=bar.querySelector('.selected')
   bar.scrollLeft=item.offsetLeft+item.offsetWidth/2-bar.offsetWidth/2
 }
 mini(page){
   if(this.utilities.render())return
   if(page==='seating'){
     const info=window.bl12Seats?.()
     if(!info)return
     const key=JSON.stringify(info)
     if(this.plan===key&&this.app.querySelector('.carGuide'))return
     this.plan=key
     const rows=info.free.map((n,i)=>'<div class="city"><span>第 '+(i+1)+' 車'+(i===info.current?' · 所在車廂':'')+'</span><b>'+n+' 空位</b></div>').join('')
     this.app.innerHTML='<div class="stack ios paper carGuide">'+nav('車內座位')+'<section class="scroll calBody"><h1>板南線</h1><p>往'+info.destination+' · 遊戲內空位</p>'+rows+'<p>上車後，走近空位點選座椅按鈕。</p></section></div>'
   }
 }
}
