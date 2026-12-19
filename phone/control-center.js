import {icon} from './icons.js'
import {songs} from './songs.js'
import {transportIcon} from './playlist.js'

const sun='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 1v2M12 21v2M1 12h2M21 12h2M4.2 4.2 5.6 5.6M18.4 18.4l1.4 1.4M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/></svg>'
const camera='<svg viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M4 6h3l2-2h6l2 2h3q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2m8 2a5 5 0 1 0 0 10 5 5 0 1 0 0-10m0 1.7a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 1 0 0-6.6M18 8h2v2h-2z"/></svg>'
const button=(k,title,content)=>'<button data-quick="'+k+'" title="'+title+'" aria-label="'+title+'">'+content+'</button>'
const slider=(key,title,pic)=>'<label class="dial"><span></span>'+pic+'<input data-dial="'+key+'" type="range" min="0" max="100" aria-label="'+title+'" aria-orientation="vertical"></label>'
const title=(el,s)=>{el.title=s;el.setAttribute('aria-label',s)}
const pressed=(el,on)=>{if(el.getAttribute('aria-pressed')!==String(on))el.setAttribute('aria-pressed',String(on))}
const text=(el,s)=>{if(el.textContent!==s)el.textContent=s}
const $=id=>document.getElementById(id)

// The overlay keeps its underlying app alive. Dismissing it never
// remounts a map, reloads an iframe, or restarts a track.
export class ControlCenter{
 constructor(phone){
    this.phone=phone;this.open=false;this.brightness=100
    this.entry=$('quick')
    this.panel=$('controls')
    this.panel.innerHTML='<div class="slab">'+
      '<article class="playing">'+button('music','音樂','<img alt=""><span><b></b><small></small></span>')+
      '<div class="skip">'+button('prev','上一首',transportIcon('next'))+button('play','播放',transportIcon('play'))+button('next','下一首',transportIcon('next'))+'</div></article>'+
      slider('brightness','螢幕亮度',sun)+slider('volume','音樂音量',transportIcon('loud'))+
      '<label for="volume" data-quick="sound"></label>'+button('context','發車提醒',icon('bell'))+
      button('lamp','手電筒',icon('lamp'))+button('camera','相機',camera)+button('settings','設定',icon('gear'))+
      button('route','捷運路線圖','<img src="phone/bus.webp" alt=""><span><b></b><small></small></span>'+icon('back'))+
      '</div>'
    this.get=k=>this.panel.querySelector('[data-quick="'+k+'"]')
    this.dial=k=>this.panel.querySelector('[data-dial="'+k+'"]')
    // The sound tile labels the same master button as the HUD. On a
    // narrow display move that button into the tile to clear the status bar.
    const narrow=matchMedia('(max-width:650px) and (orientation:portrait)')
    this.placeSpeaker=()=>{(phone.open&&narrow.matches?this.get('sound'):$('utility')).append($('volume'))}
    narrow.addEventListener('change',this.placeSpeaker)
    let y=0,owner
    this.entry.onpointerdown=e=>{
      owner=e.pointerId;y=e.clientY;this.dragged=false;this.entry.setPointerCapture(e.pointerId)
    }
    this.entry.onpointermove=e=>{
      if(owner===e.pointerId&&this.entry.hasPointerCapture(e.pointerId)&&!this.dragged&&e.clientY-y>12){
        this.dragged=true;this.toggle(true)
      }
    }
    this.entry.onclick=e=>{
       if(!this.dragged||e.detail===0)this.toggle()
       this.dragged=false
    }
    this.panel.onclick=e=>{
       const which=e.target.closest('button')?.dataset.quick
       if(which)this.tap(which)
       else if(e.target===this.panel||e.target.classList.contains('slab'))this.toggle(false)
    }
    this.panel.oninput=e=>{
       const v=Number(e.target.value)
       const key=e.target.dataset.dial
       if(key==='volume')phone.player.setVolume(v)
       if(key==='brightness'){
          this.brightness=v
          // Preserve a readable minimum and leave the cabin untouched.
          $('surface').style.setProperty('--shade',String((100-v)*.0073))
       }
       this.setDial(key,v)
    }
 }
 setDial(key,value){
    const input=this.dial(key)
    if(+input.value===value&&input.getAttribute('aria-valuetext')===value+'%')return
    if(+input.value!==value)input.value=value
    input.parentElement.style.setProperty('--fill',value+'%')
    input.setAttribute('aria-valuetext',value+'%')
 }
 toggle(on=!this.open,quiet=false){
    if(this.open===on)return
    this.open=on
    const p=this.phone
    if(on){
       document.activeElement?.blur()
       this.refresh()
    }
    p.home.inert=on||!!p.page
    p.app.inert=on||!p.page
    this.entry.setAttribute('aria-expanded',String(on))
    this.panel.hidden=!on
    $('swipe').setAttribute('aria-label',on?'收起控制中心':'回到主畫面')
    if(!quiet)p.a.sound.play('ui')
 }
 tap(key){
    const p=this.phone
    if(['prev','play','next'].includes(key))p.player.act(key)
    else if(key==='lamp')p.a.lamp()
    else{
      const page=key==='music'?'sound':key==='context'?'alarm':key
      this.toggle(false)
      if(p.page!==page)p.show(page)
      return
    }
    this.refresh()
 }
 refresh(){
    if(!this.open)return
    const p=this.phone,t=p.t,mix=p.a.sound,player=p.player
    this.setDial('brightness',this.brightness)
    this.setDial('volume',Math.round(mix.volume*100))
    const [name,,art,color]=songs[player.which]
    const music=this.get('music'),image=music.firstElementChild
    if(image.getAttribute('src')!==art){
       image.src=art
       music.parentElement.style.setProperty('--color',color+'dc')
    }
    text(music.querySelector('b'),name)
    text(music.querySelector('small'),player.loading?'載入中…':'台北公車原聲帶')
    const active=!!(player.source||player.loading)
    if(this.active!==active){
       this.active=active
       this.get('play').innerHTML=transportIcon(active?'pause':'play')
       title(this.get('play'),active?'暫停':'播放')
    }
    const muted=mix.muted
    if(muted!==this.muted){
       this.muted=muted
       const button=this.get('sound')
       button.querySelector('svg.tile')?.remove()
       button.insertAdjacentHTML('afterbegin',icon(muted?'mute':'sound').replace('<svg','<svg class="tile"'))
       title(button,muted?'靜音':'聲音')
       button.classList.toggle('enabled',!muted)
    }
    pressed(this.get('lamp'),t.lamp)
    pressed(this.get('context'),!!p.metro.alarm)
    const route=this.get('route')
    text(route.querySelector('b'),t.r[2]+'　'+t.stop.stopName)
    text(route.querySelector('small'),t.parked?'已收班　首班車 06:00':'板南線 · 第 3、4 月台')
 }
}
