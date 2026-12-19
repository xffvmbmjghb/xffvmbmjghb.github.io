// The player uses the cabin's audio clock. Suspending the page pauses the
// song in place, including the progress readout. No requests before play.
import {songs} from './songs.js'
const glyph={
 down:'M3 9.5 5 7.5 12 14.5 19 7.5 21 9.5 12 18.5Z',
 close:'M5.5 3.6 12 10.1 18.5 3.6 20.4 5.5 13.9 12 20.4 18.5 18.5 20.4 12 13.9 5.5 20.4 3.6 18.5 10.1 12 3.6 5.5Z',
 list:'M2 4h3v3H2zM8 4h14v2.5H8zM2 11h3v3H2zM8 11h14v2.5H8zM2 18h3v3H2zM8 18h14v2.5H8z',
 quiet:'M3 9h4l6-5v16l-6-5H3z',
 loud:'M1 9h4l6-5v16l-6-5H1zM13 8l1.5-1.5q5 5.5 0 11L13 16q3.7-4 0-8M17 4.2l1.5-1.5q8.5 9.3 0 18.6L17 19.8q7-7.8 0-15.6',
 loop:'M4 13H1V9q0-5 5-5h9V1l6 4.5-6 4.5V7H6q-2 0-2 2zm16-2h3v4q0 5-5 5H9v3l-6-4.5L9 14v3h9q2 0 2-2z',
 play:'M6 4c0-1.1 1.2-1.6 2-1l14 8c.8.5.8 1.5 0 2L8 21c-.8.6-2 .1-2-1z',
 pause:'M5 4q0-1 1-1h3q1 0 1 1v16q0 1-1 1H6q-1 0-1-1zM14 4q0-1 1-1h3q1 0 1 1v16q0 1-1 1h-3q-1 0-1-1z',
 next:'M21 4v16h-3v-7L5 20q-1 .4-1-1V5q0-1.4 1-1l13 7V4z'
}
const svg=g=>'<svg viewBox="0 0 24 24"><path fill="currentColor" d="'+glyph[g]+'"/></svg>'
export {svg as transportIcon}
const timestamp=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
const genres=['午夜爵士','巴薩諾瓦','城市流行','華爾滋','浩室','鋼琴獨奏','民謠','慢拍','氛圍']
const total=songs.reduce((n,[,len])=>n+len,0)
export class Playlist{
 constructor(mix){
   this.mix=mix;this.which=0;this.offset=0;this.epoch=0;this.loading=false
   mix.playlist=this
   this.repeat=false;this.notice=()=>{}
 }
 get seconds(){
   return this.source?this.offset+Math.max(0,this.mix.ctx.currentTime-this.started):this.offset
 }
 stop(){
   this.epoch++;this.loading=false;this.controller?.abort()
   if(!this.source)return
   const t=this.mix.ctx.currentTime
   this.offset=this.seconds
   this.mix.music=null
   this.level.gain.cancelScheduledValues(t)
   this.level.gain.setTargetAtTime(.0001,t,.009)
   const src=this.source,lvl=this.level
   src.onended=()=>{src.disconnect();lvl.disconnect()}
   src.stop(t+.053)
   this.source=null
 }
 async play(){
   if(this.mix.muted){this.notice('請先點右上角開啟聲音');return}
   this.mix.enable()
   const ctx=this.mix.ctx
   if(!ctx)return
   const ticket=++this.epoch,which=this.which
   this.loading=true;this.draw()
   try{
     if(this.decoded!==which){
       this.buffer=null;this.decoded=-1
       const ac=this.controller=new AbortController()
       const r=await fetch('phone/sound/song'+(which+1)+'.mp3',{signal:ac.signal})
       if(!r.ok)throw Error('offline')
       const bytes=await r.arrayBuffer()
       if(ticket!==this.epoch)return
       const clip=await ctx.decodeAudioData(bytes)
       if(ticket!==this.epoch)return
       this.buffer=clip;this.decoded=which
     }
     const src=ctx.createBufferSource()
     src.buffer=this.buffer;this.level=this.mix.gain(0)
     src.connect(this.level)
     this.source=src;this.mix.music=this.level
     this.started=ctx.currentTime
     this.mix.duck(this.started)
     this.offset=Math.min(this.offset,Math.max(0,this.buffer.duration-.085))
     src.onended=()=>{
       if(this.epoch!==ticket)return
       src.disconnect();this.level.disconnect();this.mix.music=null
       this.source=null;this.offset=0
       this.which=this.repeat?which:(which+1)%songs.length
       if(!this.mix.muted)this.play();else this.draw()
     }
     src.start(this.started,this.offset)
   }catch{
      if(ticket===this.epoch){this.source=null;this.notice('歌曲暫時無法播放')}
   }finally{
      if(ticket===this.epoch){this.loading=false;this.draw()}
   }
 }
 act(verb){
   if(verb==='list')return this.list(!this.listed)
   if(verb==='loop'){this.repeat=!this.repeat;this.draw();return}
   if(verb.startsWith('pick')){
     const i=Number(verb.slice(4))
     if(!songs[i])return
     this.list(false)
     if(i===this.which&&(this.source||this.loading))return
     this.stop()
     if(i!==this.which)this.offset=0
     this.which=i;this.seeking=false;this.play();return
   }
   if(verb==='play'){
     if(this.source||this.loading)this.stop()
     else{this.play();return}
   }else{
     const resume=this.source||this.loading
     this.stop();this.offset=0
     this.seeking=false
     this.which=(this.which+(verb==='prev'?-1:1)+songs.length)%songs.length
     if(resume){this.play();return}
   }
   this.draw()
 }
 list(open){
   const panel=this.panel
   if(!panel?.isConnected)return
   const box=panel.querySelector('.tracks')
   if(open&&!box.childElementCount){
     box.innerHTML=songs.map(([title,len,img],i)=>'<button data-do="track-pick'+i+'"><img alt="" src="'+img+'"><span>'+title+'</span><time>'+timestamp(len)+'</time></button>').join('')
   }
   this.listed=open
   box.hidden=!open
   panel.querySelector('.record').inert=open
   panel.classList.toggle('listed',open)
   this.draw()
 }
 setVolume(value){
    const slider=this.panel?.querySelector('.volume input')
    if(slider&&slider.isConnected){
       if(+slider.value!==value)slider.value=value
       slider.style.setProperty('--playhead',value+'%')
    }
    if(this.mix.volume===value/100)return
    this.mix.volume=value/100
    if(this.mix.ctx)this.mix.duck(this.mix.ctx.currentTime)
 }
 show(app,notice){
    this.notice=notice
    const btn=(name,label,g)=>'<button data-do="track-'+name+'" aria-label="'+label+'">'+svg(g)+'</button>'
    app.innerHTML='<section class="stack playlist"><div class="albumBar"><button data-do="" aria-label="回到主畫面">'+svg('down')+'</button><b>台北公車原聲帶</b>'+btn('list','曲目','list')+'</div>'+
      '<div class="record"><img alt="" draggable="false"><div class="titleline"><h3></h3><small></small>'+btn('loop','單曲循環','loop')+'</div>'+
      '<div class="playhead"><input type="range" min="0" max="1000" step="1" aria-label="播放位置"><div><span></span><span></span></div></div>'+
      '<div class="transport">'+btn('prev','上一首','next')+btn('play','播放','play')+btn('next','下一首','next')+'</div>'+
      '<div class="volume">'+svg('quiet')+'<input type="range" min="0" max="100" aria-label="音樂音量">'+svg('loud')+'</div></div><div class="tracks scroll" hidden></div></section>'
    this.panel=app.querySelector('.playlist')
    this.listed=false
    const slider=this.panel.querySelector('.playhead input')
    const vol=this.panel.querySelector('.volume input')
    this.setVolume(Math.round(this.mix.volume*100))
    vol.oninput=()=>this.setVolume(+vol.value)
    let timer,drag=false
    // WebKit may end a touch seek with an input event and no change.
    // Commit the final position once, including a tap on the track.
    const commit=()=>{
       clearTimeout(timer)
       if(!this.seeking||!slider.isConnected)return
       this.seeking=false
       const resume=this.source||this.loading
       this.stop();this.offset=slider.value/1000*songs[this.which][1]
       if(resume)this.play()
       this.draw()
    }
    slider.onpointerdown=e=>{drag=true;slider.setPointerCapture(e.pointerId)}
    slider.oninput=()=>{
       this.seeking=true;this.updateTime();clearTimeout(timer)
       if(!drag)timer=setTimeout(commit,90)
    }
    slider.onpointerup=slider.onlostpointercapture=slider.onpointercancel=()=>{
       drag=false
       clearTimeout(timer);timer=setTimeout(commit,38)
    }
    slider.onchange=commit
    this.seeking=false;this.draw()
 }
 draw(){
    const view=this.panel
    if(!view?.isConnected)return
    const [name,,art,a,b]=songs[this.which]
    view.style.background='linear-gradient(167deg,'+a+','+b+')'
    const img=view.querySelector('img')
    if(img.getAttribute('src')!==art)img.src=art
    view.querySelector('h3').textContent=name
    view.querySelector('small').textContent='0'+(this.which+1)+'　'+genres[this.which]
    view.querySelector('.albumBar b').textContent=this.listed?'沿途　·　'+songs.length+' 首　'+timestamp(Math.round(total)):'台北公車原聲帶'
    view.querySelector('[data-do=track-loop]').setAttribute('aria-pressed',String(this.repeat))
    const list=view.querySelector('[data-do=track-list]')
    list.setAttribute('aria-expanded',String(this.listed))
    list.setAttribute('aria-label',this.listed?'回到播放畫面':'曲目')
    list.innerHTML=svg(this.listed?'close':'list')
    const btn=view.querySelector('[data-do=track-play]'),playing=this.source||this.loading
    btn.innerHTML=svg(playing?'pause':'play')
    btn.setAttribute('aria-label',playing?'暫停':'播放')
    view.classList.toggle('on',!!this.source)
    view.querySelectorAll('.tracks button').forEach((el,i)=>el.setAttribute('aria-current',String(i===this.which)))
    this.updateTime()
 }
 updateTime(){
   if(!this.panel?.isConnected)return
   const slider=this.panel.querySelector('.playhead input')
   const duration=songs[this.which][1]
   if(!this.seeking)slider.value=Math.min(1000,Math.round(this.seconds/duration*1000))
   const now=duration*Number(slider.value)/1000
   slider.style.setProperty('--playhead',slider.value/10+'%')
   const [start,end]=this.panel.querySelectorAll('.playhead span')
   start.textContent=timestamp(now);end.textContent='−'+timestamp(Math.max(0,duration-now))
 }
}
